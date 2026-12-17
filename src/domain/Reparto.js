const EstadoReparto = Object.freeze(
{
    OFERTADO: 'OFERTADO',
    ACEPTADO: 'ACEPTADO',
    RECHAZADO: 'RECHAZADO',
    EXPIRADO: 'EXPIRADO',
    COMPLETADO: 'COMPLETADO',
});

/** Plazo de 60 segundos en milisegundos para aceptar una oferta de reparto (RN-14). */
const MARGEN_ACEPTACION_MS = 60 * 1000;

/**
 * Entidad Reparto: representa una oferta de entrega asignada a un repartidor con margen de 60 s (RN-14).
 */
class Reparto
{
    /**
     * @param {object} params
     * @param {string} params.id_reparto
     * @param {string} params.id_pedido
     * @param {string} params.id_repartidor
     * @param {string} [params.estado="OFERTADO"]
     * @param {string} params.ofrecido_en
     * @param {string|null} [params.respondido_en=null]
     */
    constructor(
    {
        id_reparto,
        id_pedido,
        id_repartidor,
        estado = EstadoReparto.OFERTADO,
        ofrecido_en,
        respondido_en = null,
    })
    {
        this.id_reparto = id_reparto;
        this.id_pedido = id_pedido;
        this.id_repartidor = id_repartidor;
        this.estado = estado;
        this.ofrecido_en = ofrecido_en;
        this.respondido_en = respondido_en;
    }

    /** @param {Date|string} ahora @param {number} [margenMs] @returns {boolean} */
    estaExpirado(ahora, margenMs = MARGEN_ACEPTACION_MS)
    {
        const transcurridoMs = new Date(ahora).getTime() - new Date(this.ofrecido_en).getTime();
        return transcurridoMs > margenMs;
    }

    /** @param {Date|string} ahora */
    aceptar(ahora)
    {
        this.estado = EstadoReparto.ACEPTADO;
        this.respondido_en = new Date(ahora).toISOString();
    }

    /** @param {Date|string} ahora */
    rechazar(ahora)
    {
        this.estado = EstadoReparto.RECHAZADO;
        this.respondido_en = new Date(ahora).toISOString();
    }

    
    /** @param {Date|string} ahora */
    marcarExpirado(ahora)
    {
        this.estado = EstadoReparto.EXPIRADO;
        this.respondido_en = new Date(ahora).toISOString();
    }

    // Marcamos el reparto como completado (HU-15)
    completar()
    {
        this.estado = EstadoReparto.COMPLETADO;
    }
}

module.exports = {
    Reparto,
    EstadoReparto,
    MARGEN_ACEPTACION_MS
};
