const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Valoracion
} = require('../domain/Valoracion');

class ValoracionRepositorio extends InMemoryRepository
{
    save(valoracion)
    {
        const entidad = valoracion instanceof Valoracion ? valoracion : new Valoracion(valoracion);
        if (entidad.id === undefined && entidad.id_valoracion !== undefined)
        {
            entidad.id = entidad.id_valoracion;
        }
        return super.save(entidad);
    }

    findByPedido(idPedido)
    {
        return this.findAll((v) => v.id_pedido === idPedido)[0] || null;
    }
}

module.exports = {
    ValoracionRepositorio
};