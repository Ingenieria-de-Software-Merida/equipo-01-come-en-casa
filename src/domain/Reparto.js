const EstadoReparto = Object.freeze(
{
    OFERTADO: 'OFERTADO',
    ACEPTADO: 'ACEPTADO',
    RECHAZADO: 'RECHAZADO',
    EXPIRADO: 'EXPIRADO',
    COMPLETADO: 'COMPLETADO',
});

const MARGEN_ACEPTACION_MS = 60 * 1000;

class Reparto
{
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

    estaExpirado(ahora, margenMs = MARGEN_ACEPTACION_MS)
    {
        const transcurridoMs = new Date(ahora).getTime() - new Date(this.ofrecido_en).getTime();
        return transcurridoMs > margenMs;
    }

    aceptar(ahora)
    {
        this.estado = EstadoReparto.ACEPTADO;
        this.respondido_en = new Date(ahora).toISOString();
    }

    rechazar(ahora)
    {
        this.estado = EstadoReparto.RECHAZADO;
        this.respondido_en = new Date(ahora).toISOString();
    }

    marcarExpirado(ahora)
    {
        this.estado = EstadoReparto.EXPIRADO;
        this.respondido_en = new Date(ahora).toISOString();
    }
}

module.exports = {
    Reparto,
    EstadoReparto,
    MARGEN_ACEPTACION_MS
};