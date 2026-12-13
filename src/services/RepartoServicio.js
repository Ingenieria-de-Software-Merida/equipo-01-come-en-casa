const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');
const
{
    Reparto,
    EstadoReparto
} = require('../domain/Reparto');

/**
 * Servicio de aplicación para aceptar, rechazar y reasignar ofertas de reparto (HU-12).
 */
class RepartoServicio
{
    /**
     * @param {object} deps
     * @param {import('../repositories/RepartoRepositorio').RepartoRepositorio} deps.repartos
     * @param {import('../repositories/RepartidorRepositorio').RepartidorRepositorio} deps.repartidores
     * @param {import('../repositories/InMemoryRepository').InMemoryRepository} [deps.pedidos]
     * @param {{ now: () => Date, nowIso: () => string }} deps.clock
     */
    constructor(
    {
        repartos,
        repartidores,
        pedidos = null,
        clock
    })
    {
        this.repartos = repartos;
        this.repartidores = repartidores;
        this.pedidos = pedidos;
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
    RepartoServicio
};