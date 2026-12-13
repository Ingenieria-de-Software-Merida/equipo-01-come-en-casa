const
{
    MetodoPago
} = require('./estados');

const LIMITE_EFECTIVO = 40;

class Pago
{
    constructor(
    {
        id_pago = null,
        id_pedido,
        metodo_pago,
        importe,
        estado = 'PENDIENTE',
    })
    {
        this.id_pago = id_pago;
        this.id_pedido = id_pedido;
        this.metodo_pago = metodo_pago;
        this.importe = Number(importe);
        this.estado = estado;
    }

    excedeLimiteEfectivo()
    {
        return this.metodo_pago === MetodoPago.EFECTIVO && this.importe > LIMITE_EFECTIVO;
    }
}

module.exports = {
    Pago,
    LIMITE_EFECTIVO
};