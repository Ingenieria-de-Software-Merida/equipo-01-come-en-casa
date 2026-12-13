const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Repartidor
} = require('../domain/Repartidor');

/**
 * Repositorio en memoria de repartidores indexado por id_repartidor.
 */
class RepartidorRepositorio extends InMemoryRepository
{
    /** @param {Repartidor|object} repartidor @returns {Repartidor} */
    save(repartidor)
    {
        const entidad = repartidor instanceof Repartidor ? repartidor : new Repartidor(repartidor);
        if (entidad.id === undefined && entidad.id_repartidor !== undefined)
        {
            entidad.id = entidad.id_repartidor;
        }
        return super.save(entidad);
    }

    /** @param {Array<string>} [excluirIds] @returns {Array<Repartidor>} */
    findDisponibles(excluirIds = [])
    {
        const excluidos = new Set(excluirIds);
        return this.findAll(
            (repartidor) => repartidor.disponible && !excluidos.has(repartidor.id_repartidor),
        ).sort((a, b) => b.prioridad - a.prioridad);
    }
}

module.exports = {
    RepartidorRepositorio
};