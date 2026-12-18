const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');
const
{
    Reparto,
    EstadoReparto
} = require('../domain/Reparto');
const
{
    EstadoPedido
} = require('../domain/estados');

const PLAZO_SIN_REPARTIDORES_MS = 15 * 60 * 1000;
const MAX_RECHAZOS_SIN_PENALIZAR = 5;

function calcularDistanciaLineaRecta(origen, destinoRepartidor)
{
    if (typeof destinoRepartidor.distancia_km === 'number')
    {
        return destinoRepartidor.distancia_km;
    }

    if (
        origen &&
        typeof origen.lat === 'number' &&
        typeof origen.lng === 'number' &&
        typeof destinoRepartidor.lat === 'number' &&
        typeof destinoRepartidor.lng === 'number'
    )
    {
        const dLat = origen.lat - destinoRepartidor.lat;
        const dLng = origen.lng - destinoRepartidor.lng;
        return Math.sqrt(dLat * dLat + dLng * dLng);
    }

    return Number.POSITIVE_INFINITY;
}

/**
 * Servicio de aplicación para asignar, reasignar, aceptar o rechazar ofertas de reparto (HU-12 y HU-13).
 */
class RepartoServicio
{
    /**
     * @param {object} deps
     * @param {import('../repositories/RepartoRepositorio').RepartoRepositorio} deps.repartos
     * @param {import('../repositories/RepartidorRepositorio').RepartidorRepositorio} deps.repartidores
     * @param {import('../repositories/InMemoryRepository').InMemoryRepository} [deps.pedidos]
     * @param {object} [deps.pasarelaPago]
     * @param {object} [deps.notificaciones]
     * @param {{ now: () => Date, nowIso: () => string }} deps.clock
     */
    constructor(
    {
        repartos,
        repartidores,
        pedidos = null,
        pasarelaPago = null,
        notificaciones = null,
        clock
    })
    {
        this.repartos = repartos;
        this.repartidores = repartidores;
        this.pedidos = pedidos;
        this.pasarelaPago = pasarelaPago;
        this.notificaciones = notificaciones;
        this.clock = clock;
    }

    /**
     * Procesa la respuesta de un repartidor a una oferta de reparto (CA1 y CA2, RN-14 y RN-18).
     *
     * @param {string} idReparto
     * @param {object} [opciones]
     * @param {string} [opciones.id_repartidor]
     * @param {boolean} [opciones.aceptar=true]
     * @returns {object}
     */
    aceptarOferta(idReparto,
    {
        id_repartidor,
        aceptar = true
    } = {})
    {
        if (!idReparto)
        {
            throw new BusinessRuleError(400, 'El identificador de la oferta es obligatorio');
        }

        const reparto = this.repartos.findById(idReparto);
        if (!reparto)
        {
            throw new BusinessRuleError(404, 'Oferta de reparto no encontrada');
        }

        if (reparto.estado !== EstadoReparto.OFERTADO)
        {
            throw new BusinessRuleError(409, 'La oferta de reparto ya no está pendiente');
        }

        if (id_repartidor && id_repartidor !== reparto.id_repartidor)
        {
            throw new BusinessRuleError(409, 'La oferta no corresponde al repartidor indicado');
        }

        const repartidor = this.repartidores.findById(reparto.id_repartidor);
        if (!repartidor)
        {
            throw new BusinessRuleError(404, 'Repartidor no encontrado');
        }

        const ahora = this.clock.now();

        if (reparto.estaExpirado(ahora))
        {
            reparto.marcarExpirado(ahora);
            this.repartos.save(reparto);

            repartidor.registrarRechazo();
            this.repartidores.save(repartidor);

            this._reasignarSiguiente(reparto.id_pedido, ahora);

            throw new BusinessRuleError(
                409,
                'El plazo de 60 segundos para aceptar la oferta ha expirado',
            );
        }

        if (aceptar === false)
        {
            reparto.rechazar(ahora);
            this.repartos.save(reparto);

            repartidor.registrarRechazo();
            this.repartidores.save(repartidor);

            const reasignadoA = this._reasignarSiguiente(reparto.id_pedido, ahora);
            return {
                reparto,
                reasignadoA
            };
        }

        reparto.aceptar(ahora);
        this.repartos.save(reparto);

        repartidor.registrarAceptacion();
        this.repartidores.save(repartidor);

        if (this.pedidos)
        {
            const pedido =
                this.pedidos.findById(reparto.id_pedido) ||
                this.pedidos.findAll((p) => p.id_pedido === reparto.id_pedido)[0];
            if (pedido)
            {
                pedido.id_repartidor = repartidor.id_repartidor;
                this.pedidos.save(pedido);
            }
        }

        return {
            reparto,
            repartidor
        };
    }

    // Confirmamos la entrega del pedido mediante el PIN (HU-15)
    confirmarEntrega(idReparto,
    {
        id_repartidor,
        pin
    } = {})
    {
        // Comprobamos los datos obligatorios
        if (!idReparto || !id_repartidor)
        {
            throw new BusinessRuleError(400,
                'El reparto y el repartidor son obligatorios');
        }

        // Buscamos el reparto
        const reparto = this.repartos.findById(idReparto);

        if (!reparto)
        {
            throw new BusinessRuleError(404,
                'Reparto no encontrado');
        }

        // Comprobamos que el reparto ha sido aceptado
        if (reparto.estado !== EstadoReparto.ACEPTADO)
        {
            throw new BusinessRuleError(409,
                'El reparto no se encuentra aceptado');
        }

        // Comprobamos que corresponde al repartidor
        if (reparto.id_repartidor !== id_repartidor)
        {
            throw new BusinessRuleError(409,
                'El reparto no corresponde al repartidor indicado');
        }

        // Buscamos el pedido asociado al reparto
        const pedido = this.pedidos ?
            this.pedidos.findById(reparto.id_pedido) :
            null;

        if (!pedido)
        {
            throw new BusinessRuleError(404,
                'Pedido no encontrado');
        }

        // Comprobamos el repartidor asignado al pedido
        if (pedido.id_repartidor !== id_repartidor)
        {
            throw new BusinessRuleError(409,
                'El pedido no corresponde al repartidor indicado');
        }

        // Confirmamos el pedido y completamos el reparto
        pedido.confirmarEntrega(pin, this.clock.now());
        reparto.completar();

        // Guardamos los cambios
        this.pedidos.save(pedido);
        this.repartos.save(reparto);

        return {
            id_pedido: pedido.id_pedido,
            id_reparto: reparto.id_reparto,
            estado_pedido: pedido.estado,
            estado_reparto: reparto.estado,
            entregado_en: pedido.entregado_en
        };
    }

    /**
     * Asigna o reasigna un pedido en estado EN_PREPARACION según distancia y prioridad (HU-13, CA1 y CA3).
     *
     * @param {string|object} entrada id_pedido o { id_pedido }
     * @returns {object}
     */
    asignarPedido(entrada)
    {
        const idPedido = typeof entrada === 'string' ? entrada : entrada && entrada.id_pedido;
        if (!idPedido)
        {
            throw new BusinessRuleError(400, 'El identificador del pedido es obligatorio');
        }

        if (!this.pedidos)
        {
            throw new BusinessRuleError(404, 'Pedido no encontrado');
        }

        const pedido =
            this.pedidos.findById(idPedido) ||
            this.pedidos.findAll((p) => p.id_pedido === idPedido)[0];

        if (!pedido)
        {
            throw new BusinessRuleError(404, 'Pedido no encontrado');
        }

        if (pedido.estado !== EstadoPedido.EN_PREPARACION)
        {
            throw new BusinessRuleError(
                409,
                'Solo se pueden asignar repartidores a pedidos en preparación',
            );
        }

        const ahora = this.clock.now();
        const previos = this.repartos.findByPedido(idPedido);
        const excluidos = previos
            .filter((r) => [EstadoReparto.RECHAZADO, EstadoReparto.EXPIRADO].includes(r.estado), )
            .map((r) => r.id_repartidor);

        const disponibles = this.repartidores.findDisponibles(excluidos);
        const ordenados = this._ordenarCandidatos(disponibles, pedido);

        if (ordenados.length === 0)
        {
            const referenciaTiempo = pedido.preparacion_iniciada_en || pedido.creado_en;
            const transcurridoMs = referenciaTiempo ?
                new Date(ahora).getTime() - new Date(referenciaTiempo).getTime() :
                PLAZO_SIN_REPARTIDORES_MS;

            if (transcurridoMs >= PLAZO_SIN_REPARTIDORES_MS || excluidos.length > 0)
            {
                this._cancelarYReembolsarPedido(pedido, ahora);
                throw new BusinessRuleError(
                    409,
                    'No hay repartidores disponibles; el pedido ha sido cancelado y reembolsado',
                );
            }

            throw new BusinessRuleError(
                409,
                'No hay repartidores disponibles en este momento',
            );
        }

        const elegido = ordenados[0];
        const nuevoId = `RPT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const oferta = new Reparto(
        {
            id_reparto: nuevoId,
            id_pedido: idPedido,
            id_repartidor: elegido.id_repartidor,
            estado: EstadoReparto.OFERTADO,
            ofrecido_en: this.clock.nowIso(),
        });

        this.repartos.save(oferta);
        return oferta;
    }

    /** Alias conveniente para llamadas con objeto { id_pedido }. */
    asignarOReasignarPedido(params)
    {
        return this.asignarPedido(params);
    }

    /**
     * Registra un rechazo o ausencia de respuesta y penaliza prioridad si supera 5 consecutivos (HU-13 CA2, RN-18).
     *
     * @param {string} idRepartidor
     * @param {string} [idPedido]
     * @returns {object}
     */
    registrarRechazoReparto(idRepartidor, idPedido = null)
    {
        const repartidor = this.repartidores.findById(idRepartidor);
        if (!repartidor)
        {
            throw new BusinessRuleError(404, 'Repartidor no encontrado');
        }

        repartidor.rechazos_consecutivos = (repartidor.rechazos_consecutivos || 0) + 1;
        let prioridadReducida = false;

        if (repartidor.rechazos_consecutivos > MAX_RECHAZOS_SIN_PENALIZAR)
        {
            repartidor.prioridad = Math.max(1, (repartidor.prioridad || 2) - 1);
            prioridadReducida = true;
        }

        this.repartidores.save(repartidor);

        const reasignadoA = idPedido ?
            this._reasignarSiguiente(idPedido, this.clock.now()) :
            null;

        return {
            repartidor,
            prioridadReducida,
            reasignadoA,
        };
    }

    _ordenarCandidatos(candidatos, pedido)
    {
        const origen = pedido && pedido.ubicacion_restaurante ? pedido.ubicacion_restaurante : null;

        return [...candidatos].sort((a, b) =>
        {
            const distA = calcularDistanciaLineaRecta(origen, a);
            const distB = calcularDistanciaLineaRecta(origen, b);
            if (distA !== distB)
            {
                return distA - distB;
            }

            const prioA = a.prioridad ?? 0;
            const prioB = b.prioridad ?? 0;
            if (prioB !== prioA)
            {
                return prioB - prioA;
            }

            const valA = a.valoracion_media ?? a.valoracion ?? 0;
            const valB = b.valoracion_media ?? b.valoracion ?? 0;
            if (valB !== valA)
            {
                return valB - valA;
            }

            const rechA = a.rechazos_consecutivos ?? 0;
            const rechB = b.rechazos_consecutivos ?? 0;
            return rechA - rechB;
        });
    }

    _cancelarYReembolsarPedido(pedido, ahora)
    {
        pedido.estado = EstadoPedido.CANCELADO;
        pedido.cancelado_en = new Date(ahora).toISOString();
        if (this.pedidos && typeof this.pedidos.save === 'function')
        {
            this.pedidos.save(pedido);
        }

        if (this.pasarelaPago && typeof this.pasarelaPago.reembolsar === 'function')
        {
            this.pasarelaPago.reembolsar(pedido.id_pedido, pedido.importe_total);
        }

        if (this.notificaciones && typeof this.notificaciones.notificar === 'function')
        {
            if (pedido.id_cliente)
            {
                this.notificaciones.notificar(
                    pedido.id_cliente,
                    'PEDIDO_CANCELADO',
                    `Tu pedido ${pedido.id_pedido} ha sido cancelado por falta de repartidores disponibles y se ha reembolsado su importe.`,
                );
            }
            if (pedido.id_restaurante)
            {
                this.notificaciones.notificar(
                    pedido.id_restaurante,
                    'PEDIDO_CANCELADO',
                    `El pedido ${pedido.id_pedido} ha sido cancelado por falta de repartidores disponibles.`,
                );
            }
        }
    }

    /** @param {string} idPedido @param {Date} ahora @returns {object|null} */
    _reasignarSiguiente(idPedido, ahora)
    {
        const previos = this.repartos.findByPedido(idPedido);
        const excluidos = previos.map((r) => r.id_repartidor);
        const candidatos = this.repartidores.findDisponibles(excluidos);

        if (candidatos.length === 0)
        {
            return null;
        }

        const siguiente = candidatos[0];
        const nuevoId = `RPT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const nuevaOferta = new Reparto(
        {
            id_reparto: nuevoId,
            id_pedido: idPedido,
            id_repartidor: siguiente.id_repartidor,
            estado: EstadoReparto.OFERTADO,
            ofrecido_en: new Date(ahora).toISOString(),
        });

        return this.repartos.save(nuevaOferta);
    }
}

module.exports = {
    RepartoServicio,
    PLAZO_SIN_REPARTIDORES_MS,
    MAX_RECHAZOS_SIN_PENALIZAR,
};