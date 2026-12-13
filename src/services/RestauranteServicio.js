const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');

/** Duración máxima en minutos para pausar la recepción de pedidos (RN-04). */
const MAX_PAUSA_MINUTOS = 60;

/**
 * Servicio de aplicación para pausar la recepción de pedidos en un restaurante (HU-04).
 */
class RestauranteServicio
{
    /**
     * @param {object} deps
     * @param {import('../repositories/RestauranteRepositorio').RestauranteRepositorio} deps.restaurantes
     * @param {{ now: () => Date, nowIso: () => string }} deps.clock
     */
    constructor(
    {
        restaurantes,
        clock
    })
    {
        this.restaurantes = restaurantes;
        this.clock = clock;
    }

    /** Activa una pausa de hasta 60 min (RN-04). @param {string} restauranteId @param {number} duracionMinutos @returns {object} */
    pausarRecepcion(restauranteId, duracionMinutos)
    {
        const restaurante =
            this.restaurantes.findById(restauranteId) ||
            this.restaurantes.findAll((r) => r.id_restaurante === restauranteId)[0];

        if (!restaurante)
        {
            throw new BusinessRuleError(404, 'Restaurante no encontrado');
        }

        if (
            duracionMinutos === null ||
            duracionMinutos === undefined ||
            typeof duracionMinutos !== 'number' ||
            Number.isNaN(duracionMinutos) ||
            duracionMinutos <= 0 ||
            duracionMinutos > MAX_PAUSA_MINUTOS
        )
        {
            throw new BusinessRuleError(400, 'El límite máximo de pausa es de 60 minutos');
        }

        const ahora = this.clock.now();
        if (restaurante.estaPausado(ahora))
        {
            throw new BusinessRuleError(
                409,
                'La pausa no puede modificarse ni cancelarse una vez iniciada',
            );
        }

        const pausaHasta = new Date(ahora.getTime() + duracionMinutos * 60 * 1000).toISOString();
        restaurante.pausa_hasta = pausaHasta;
        this.restaurantes.save(restaurante);

        return {
            id_restaurante: restaurante.id_restaurante,
            pausaHasta,
            pausa_hasta: pausaHasta,
        };
    }
}

module.exports = {
    RestauranteServicio,
    MAX_PAUSA_MINUTOS
};