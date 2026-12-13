const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Valoracion
} = require('../domain/Valoracion');

/**
 * Repositorio en memoria de valoraciones indexado por id_valoracion.
 */
class ValoracionRepositorio extends InMemoryRepository
{
    /** @param {Valoracion|object} valoracion @returns {Valoracion} */
    save(valoracion)
    {
        const entidad = valoracion instanceof Valoracion ? valoracion : new Valoracion(valoracion);
        if (entidad.id === undefined && entidad.id_valoracion !== undefined)
        {
            entidad.id = entidad.id_valoracion;
        }
        return super.save(entidad);
    }

    /** @param {string} idPedido @returns {Valoracion|null} */
    findByPedido(idPedido)
    {
        return this.findAll((v) => v.id_pedido === idPedido)[0] || null;
    }
}

module.exports = {
    ValoracionRepositorio
};