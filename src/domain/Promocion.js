/**
 * Entidad Promocion: representa un código promocional o descuento aplicable a un pedido (RN-10, RN-11).
 */
class Promocion
{
    /**
     * @param {object} params
     * @param {string} params.codigo
     * @param {number} [params.descuento_porcentaje=0]
     * @param {number} [params.descuento_fijo=0]
     * @param {boolean} [params.envio_gratis=false]
     * @param {boolean} [params.activa=true]
     */
    constructor(
    {
        codigo,
        descuento_porcentaje = 0,
        descuento_fijo = 0,
        envio_gratis = false,
        activa = true,
    })
    {
        this.codigo = codigo;
        this.descuento_porcentaje = Number(descuento_porcentaje);
        this.descuento_fijo = Number(descuento_fijo);
        this.envio_gratis = Boolean(envio_gratis);
        this.activa = Boolean(activa);
    }

    /** @param {number} subtotal @param {number} gastosEnvio @returns {number} */
    aplicar(subtotal, gastosEnvio)
    {
        const envio = this.envio_gratis ? 0 : gastosEnvio;
        const descuento = subtotal * (this.descuento_porcentaje / 100) + this.descuento_fijo;
        return Math.max(0, Number((subtotal - descuento + envio).toFixed(2)));
    }
}

module.exports = {
    Promocion
};