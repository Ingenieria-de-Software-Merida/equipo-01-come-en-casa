const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Promocion
} = require('../domain/Promocion');

/**
 * Repositorio en memoria de promociones indexado por código.
 */
class PromocionRepositorio extends InMemoryRepository
{
    /** @param {Promocion|object} promocion @returns {Promocion} */
    save(promocion)
    {
        const entidad = promocion instanceof Promocion ? promocion : new Promocion(promocion);
        if (entidad.id === undefined && entidad.codigo !== undefined)
        {
            entidad.id = entidad.codigo;
        }
        return super.save(entidad);
    }

    /** @param {string} codigo @returns {Promocion|null} */
    findByCodigo(codigo)
    {
        if (!codigo)
        {
            return null;
        }
        return this.findAll((p) => p.codigo === codigo && p.activa)[0] || null;
    }
}

module.exports = {
    PromocionRepositorio
};