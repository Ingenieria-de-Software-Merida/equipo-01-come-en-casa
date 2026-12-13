const
{
    MetodoPago
} = require('./estados');

/** Límite máximo en euros para pagos en efectivo (RN-09). */
const LIMITE_EFECTIVO = 40;

/**
 * Entidad Pago: representa el pago asociado a un pedido y valida el límite en efectivo (RN-09).
 */
class Pago
{
    /**
     * @param {object} params
     * @param {string|null} [params.id_pago=null]
     * @param {string|null} params.id_pedido
     * @param {string} params.metodo_pago
     * @param {number} params.importe
     * @param {string} [params.estado="PENDIENTE"]
     */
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

    /** @returns {boolean} true si es EFECTIVO y supera 40 €. */
    excedeLimiteEfectivo()
    {
        return this.metodo_pago === MetodoPago.EFECTIVO && this.importe > LIMITE_EFECTIVO;
    }
}

module.exports = {
    Pago,
    LIMITE_EFECTIVO
};