const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Promocion
} = require('../domain/Promocion');

class PromocionRepositorio extends InMemoryRepository
{
    save(promocion)
    {
        const entidad = promocion instanceof Promocion ? promocion : new Promocion(promocion);
        if (entidad.id === undefined && entidad.codigo !== undefined)
        {
            entidad.id = entidad.codigo;
        }
        return super.save(entidad);
    }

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