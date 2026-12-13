const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Restaurante
} = require('../domain/Restaurante');

class RestauranteRepositorio extends InMemoryRepository
{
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