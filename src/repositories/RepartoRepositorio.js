const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Reparto,
    EstadoReparto
} = require('../domain/Reparto');

/**
 * Repositorio en memoria de ofertas de reparto indexado por id_reparto.
 */
class RepartoRepositorio extends InMemoryRepository
{
    /** @param {Reparto|object} reparto @returns {Reparto} */
    save(reparto)
    {
        const entidad = reparto instanceof Reparto ? reparto : new Reparto(reparto);
        if (entidad.id === undefined && entidad.id_reparto !== undefined)
        {
            entidad.id = entidad.id_reparto;
        }
        return super.save(entidad);
    }

    /** @returns {Array<Reparto>} */
    findOfertasPendientes()
    {
        return this.findAll((reparto) => reparto.estado === EstadoReparto.OFERTADO);
    }

    /** @param {string} idPedido @returns {Array<Reparto>} */
    findByPedido(idPedido)
    {
        return this.findAll((reparto) => reparto.id_pedido === idPedido);
    }

    /** @param {string} idPedido @returns {Reparto|null} */
    findPendienteByPedido(idPedido)
    {
        return (
            this.findAll(
                (reparto) =>
                reparto.id_pedido === idPedido && reparto.estado === EstadoReparto.OFERTADO,
            )[0] || null
        );
    }
}

module.exports = {
    RepartoRepositorio
};