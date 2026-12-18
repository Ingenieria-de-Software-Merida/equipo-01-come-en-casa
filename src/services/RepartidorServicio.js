const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');

/**
 * Servicio de aplicación para gestionar la
 * disponibilidad de los repartidores (HU-11).
 */
class RepartidorServicio
{
    constructor(
    {
        repartidores
    })
    {
        this.repartidores = repartidores;
    }

    cambiarDisponibilidad(idRepartidor, disponible)
    {
        const repartidor =
            this.repartidores.findById(idRepartidor);

        if (!repartidor)
        {
            throw new BusinessRuleError(
                404,
                'Repartidor no encontrado'
            );
        }

        repartidor.cambiarDisponibilidad(disponible);

        this.repartidores.save(repartidor);

        return repartidor;
    }
}

module.exports = {
    RepartidorServicio
};