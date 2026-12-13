const VENTANA_MODIFICACION_MS = 24 * 60 * 60 * 1000;

class Valoracion
{
    constructor(
    {
        id_valoracion,
        id_pedido,
        id_cliente,
        id_restaurante = null,
        id_repartidor = null,
        puntuacion_restaurante,
        puntuacion_repartidor,
        propina = 0,
        comentario = '',
        entregado_en = null,
        creado_en = null,
        actualizado_en = null,
    })
    {
        this.id_valoracion = id_valoracion;
        this.id_pedido = id_pedido;
        this.id_cliente = id_cliente;
        this.id_restaurante = id_restaurante;
        this.id_repartidor = id_repartidor;
        this.puntuacion_restaurante = Number(puntuacion_restaurante);
        this.puntuacion_repartidor = Number(puntuacion_repartidor);
        this.propina = Number(propina);
        this.comentario = comentario;
        this.entregado_en = entregado_en;
        this.creado_en = creado_en;
        this.actualizado_en = actualizado_en;
    }

    esModificable(ahora, ventanaMs = VENTANA_MODIFICACION_MS)
    {
        const referencia = this.entregado_en || this.creado_en;
        if (!referencia)
        {
            return false;
        }
        const transcurridoMs = new Date(ahora).getTime() - new Date(referencia).getTime();
        return transcurridoMs <= ventanaMs;
    }
}

module.exports = {
    Valoracion,
    VENTANA_MODIFICACION_MS
};