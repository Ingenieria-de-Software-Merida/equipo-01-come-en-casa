/** Ventana temporal de 24 h en milisegundos para modificar una valoración (RN-17). */
const VENTANA_MODIFICACION_MS = 24 * 60 * 60 * 1000;

/**
 * Entidad Valoracion: representa la calificación de 1 a 5 estrellas, propina y ventana de 24 h (RN-17).
 */
class Valoracion
{
    /**
     * @param {object} params
     * @param {string} params.id_valoracion
     * @param {string} params.id_pedido
     * @param {string} params.id_cliente
     * @param {string|null} [params.id_restaurante=null]
     * @param {string|null} [params.id_repartidor=null]
     * @param {number} params.puntuacion_restaurante
     * @param {number} params.puntuacion_repartidor
     * @param {number} [params.propina=0]
     * @param {string} [params.comentario=""]
     * @param {string|null} [params.entregado_en=null]
     * @param {string|null} [params.creado_en=null]
     * @param {string|null} [params.actualizado_en=null]
     */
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

    /** @param {Date|string} ahora @param {number} [ventanaMs] @returns {boolean} */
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