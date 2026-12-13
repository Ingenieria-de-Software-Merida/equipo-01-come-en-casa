const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');

class InMemoryPasarelaPago
{
    constructor(
    {
        fallarSiguienteCobro = false
    } = {})
    {
        this.fallarSiguienteCobro = fallarSiguienteCobro;
        this.cobros = [];
        this.reembolsos = [];
    }

    cobrarPedido(pedidoId, importe, metodoPago)
    {
        if (this.fallarSiguienteCobro)
        {
            this.fallarSiguienteCobro = false;
            throw new BusinessRuleError(502, 'Error al procesar el pago en la pasarela externa');
        }

        const transaccion = {
            id: `TRX-${this.cobros.length + 1}`,
            pedidoId,
            importe,
            metodoPago,
            estado: 'APROBADO',
        };

        this.cobros.push(transaccion);
        return transaccion;
    }

    reembolsar(pedidoId, importe)
    {
        const devolucion = {
            id: `REF-${this.reembolsos.length + 1}`,
            pedidoId,
            importe,
            estado: 'REEMBOLSADO',
        };

        this.reembolsos.push(devolucion);
        return devolucion;
    }
}

module.exports = {
    InMemoryPasarelaPago
};