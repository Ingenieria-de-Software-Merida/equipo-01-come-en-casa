const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');
const
{
    Pedido,
    GASTOS_ENVIO_BASE
} = require('../domain/Pedido');
const
{
    Pago
} = require('../domain/Pago');
const
{
    EstadoPedido,
    MetodoPago
} = require('../domain/estados');

/**
 * Servicio de aplicación para crear pedidos (HU-07) y gestionar la respuesta del restaurante (HU-08).
 */
class PedidoServicio
{
    /**
     * @param {object} deps
     * @param {import("../repositories/PedidoRepositorio").PedidoRepositorio} deps.pedidos
     * @param {import("../repositories/RestauranteRepositorio").RestauranteRepositorio} deps.restaurantes
     * @param {import("../repositories/InMemoryRepository").InMemoryRepository} deps.platos
     * @param {import("../repositories/PromocionRepositorio").PromocionRepositorio} deps.promociones
     * @param {import("./InMemoryPasarelaPago").InMemoryPasarelaPago} [deps.pasarelaPago]
     * @param {import("./InMemoryNotificaciones").InMemoryNotificaciones} [deps.notificaciones]
     * @param {{ now: () => Date, nowIso: () => string }} deps.clock
     */
    constructor(
    {
        pedidos,
        restaurantes,
        platos,
        promociones,
        pasarelaPago,
        notificaciones,
        clock,
    })
    {
        this.pedidos = pedidos;
        this.restaurantes = restaurantes;
        this.platos = platos;
        this.promociones = promociones;
        this.pasarelaPago = pasarelaPago;
        this.notificaciones = notificaciones;
        this.clock = clock;
    }

    /** Crea un pedido validando RN-08, RN-09, RN-10, RN-11 y RN-15. @param {object} datos @returns {Pedido} */
    crearPedido(datos)
    {
        const
        {
            id_cliente,
            id_restaurante,
            lineas = [],
            metodo_pago = MetodoPago.TARJETA,
            codigo_promo = null,
            codigos_promo = null,
            distancia_km = 0,
        } = datos ||
        {};

        if (!id_cliente || !id_restaurante || !Array.isArray(lineas) || lineas.length === 0)
        {
            throw new BusinessRuleError(400, 'Faltan datos obligatorios para crear el pedido');
        }

        const restaurante =
            this.restaurantes.findById(id_restaurante) ||
            this.restaurantes.findAll((r) => r.id_restaurante === id_restaurante)[0];

        if (!restaurante)
        {
            throw new BusinessRuleError(404, 'Restaurante no encontrado');
        }

        const ahora = this.clock.now();
        if (typeof restaurante.estaPausado === 'function' && restaurante.estaPausado(ahora))
        {
            throw new BusinessRuleError(
                409,
                'El restaurante tiene la recepción de pedidos pausada temporalmente',
            );
        }
        this._validarCierreCocina(restaurante, ahora);

        const
        {
            subtotal,
            maxTcocina
        } = this._resolverLineas(lineas);
        const esPrimerPedido = this.pedidos.esPrimerPedido(id_cliente);

        const listaPromos = Array.isArray(codigos_promo) ?
            codigos_promo.filter(Boolean) :
            codigo_promo ? [codigo_promo] : [];

        if (listaPromos.length > 1 || (esPrimerPedido && listaPromos.length >= 1))
        {
            throw new BusinessRuleError(400, 'Solo se autoriza una promoción por pedido');
        }

        let gastosEnvio = esPrimerPedido ? 0 : GASTOS_ENVIO_BASE;
        let importeTotal = Number((subtotal + gastosEnvio).toFixed(2));
        let promoAplicada = null;

        if (listaPromos.length === 1)
        {
            const promo = this.promociones.findByCodigo(listaPromos[0]);
            if (!promo)
            {
                throw new BusinessRuleError(404, 'Código promocional no válido o inactivo');
            }
            promoAplicada = promo.codigo;
            if (promo.envio_gratis)
            {
                gastosEnvio = 0;
            }
            importeTotal = promo.aplicar(subtotal, GASTOS_ENVIO_BASE);
        }

        const pago = new Pago(
        {
            id_pedido: null,
            metodo_pago,
            importe: importeTotal,
        });

        if (pago.excedeLimiteEfectivo())
        {
            throw new BusinessRuleError(400, 'Los pagos en mano no pueden exceder los 40 €');
        }

        const tiempoEstimadoMin = Math.round(maxTcocina + (Number(distancia_km) / 20) * 60);
        const idPedido = `PED-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        if (metodo_pago !== MetodoPago.EFECTIVO && this.pasarelaPago)
        {
            this.pasarelaPago.cobrarPedido(idPedido, importeTotal, metodo_pago);
        }

        const pedido = new Pedido(
        {
            id_pedido: idPedido,
            id_cliente,
            id_restaurante,
            estado: EstadoPedido.PENDIENTE_ACEPTACION,
            lineas,
            gastos_envio: gastosEnvio,
            importe_total: importeTotal,
            metodo_pago,
            codigo_promo: promoAplicada,
            distancia_km: Number(distancia_km),
            tiempo_estimado_min: tiempoEstimadoMin,
            creado_en: new Date(ahora).toISOString(),
        });

        this.pedidos.save(pedido);

        if (this.notificaciones)
        {
            this.notificaciones.notificar(
                id_restaurante,
                'NUEVO_PEDIDO',
                `Nuevo pedido ${idPedido} recibido`,
            );
        }

        return pedido;
    }

    /** @param {object} restaurante @param {Date} ahora */
    _validarCierreCocina(restaurante, ahora)
    {
        if (!restaurante.horario_cierre)
        {
            return;
        }
        const [horas, minutos] = String(restaurante.horario_cierre).split(':').map(Number);
        const cierre = new Date(ahora);
        cierre.setUTCHours(horas, minutos, 0, 0);

        const margenMin = Number(restaurante.margen_cierre_min ?? 15);
        const diffMin = (cierre.getTime() - new Date(ahora).getTime()) / (60 * 1000);

        if (diffMin < margenMin)
        {
            throw new BusinessRuleError(
                400,
                'No se aceptan pedidos por cierre inminente de cocina',
            );
        }
    }

    /** @param {Array<object>} lineas @returns {{ subtotal: number, maxTcocina: number }} */
    _resolverLineas(lineas)
    {
        let subtotal = 0;
        let maxTcocina = 0;

        for (const linea of lineas)
        {
            const plato =
                this.platos.findById(linea.id_plato) ||
                this.platos.findAll((p) => p.id_plato === linea.id_plato)[0];

            const precio = plato ? Number(plato.precio) : Number(linea.precio || 0);
            const cantidad = Number(linea.cantidad || 1);
            const tcocina = plato ?
                Number(plato.tiempo_preparacion_min || 0) :
                Number(linea.tiempo_preparacion_min || 0);

            subtotal += precio * cantidad;
            if (tcocina > maxTcocina)
            {
                maxTcocina = tcocina;
            }
        }

        return {
            subtotal,
            maxTcocina
        };
    }

    /** Procesa la aceptación o rechazo del restaurante dentro de 5 min (RN-12). @returns {Pedido} */
    responderPedido(pedidoId, restauranteId, aceptado, motivo = null)
    {
        if (!pedidoId || !restauranteId || typeof aceptado !== 'boolean')
        {
            throw new BusinessRuleError(400, 'Faltan datos obligatorios para responder al pedido');
        }

        const pedido = this.pedidos.findById(pedidoId);
        if (!pedido)
        {
            throw new BusinessRuleError(404, 'Pedido no encontrado');
        }

        if (pedido.id_restaurante !== restauranteId)
        {
            throw new BusinessRuleError(409, 'El pedido no pertenece al restaurante indicado');
        }

        const ahora = this.clock.now();

        if (pedido.estaExpiradoParaRestaurante(ahora))
        {
            pedido.cancelar();
            this.pedidos.save(pedido);

            if (pedido.metodo_pago !== MetodoPago.EFECTIVO && this.pasarelaPago)
            {
                this.pasarelaPago.reembolsar(pedido.id_pedido, pedido.importe_total);
            }

            if (this.notificaciones)
            {
                this.notificaciones.notificar(
                    pedido.id_cliente,
                    'PEDIDO_CANCELADO',
                    'Pedido cancelado automáticamente por expiración del plazo de 5 minutos',
                );
            }

            throw new BusinessRuleError(
                409,
                'El plazo de 5 minutos para aceptar el pedido ha expirado',
            );
        }

        if (!aceptado)
        {
            pedido.cancelar();
            this.pedidos.save(pedido);

            if (pedido.metodo_pago !== MetodoPago.EFECTIVO && this.pasarelaPago)
            {
                this.pasarelaPago.reembolsar(pedido.id_pedido, pedido.importe_total);
            }

            if (this.notificaciones)
            {
                this.notificaciones.notificar(
                    pedido.id_cliente,
                    'PEDIDO_CANCELADO',
                    motivo || 'El restaurante ha rechazado el pedido',
                );
            }

            return pedido;
        }

        pedido.aceptar();
        this.pedidos.save(pedido);

        if (this.notificaciones)
        {
            this.notificaciones.notificar(
                pedido.id_cliente,
                'PEDIDO_ACEPTADO',
                'Tu pedido ha sido aceptado por el restaurante',
            );
        }

        return pedido;
    }
}

module.exports = {
    PedidoServicio
};