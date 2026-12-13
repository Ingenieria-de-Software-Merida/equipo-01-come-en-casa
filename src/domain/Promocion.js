class Promocion
{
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