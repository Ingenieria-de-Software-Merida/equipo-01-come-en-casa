const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Restaurante
} = require('../domain/Restaurante');

/**
 * Repositorio en memoria de restaurantes indexado por id_restaurante.
 */
class RestauranteRepositorio extends InMemoryRepository
{
    /** @param {Restaurante|object} restaurante @returns {Restaurante} */
    save(restaurante)
    {
        const entidad = restaurante instanceof Restaurante ? restaurante : new Restaurante(restaurante);
        if (entidad.id === undefined && entidad.id_restaurante !== undefined)
        {
            entidad.id = entidad.id_restaurante;
        }
        return super.save(entidad);
    }
}

module.exports = {
    RestauranteRepositorio
};