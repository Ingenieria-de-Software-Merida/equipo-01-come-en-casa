const
{
    EstadoPedido
} = require('./estados');

const GASTOS_ENVIO_BASE = 2.99;

class Pedido
{
    constructor(
    {
        id_pedido,
        id_cliente,
        id_restaurante,
        id_repartidor = null,
        estado = EstadoPedido.PENDIENTE_ACEPTACION,
        lineas = [],
        importe_total = 0,
        gastos_envio = GASTOS_ENVIO_BASE,
        metodo_pago,
        codigo_promo = null,
        pin_entrega = null,
        distancia_km = 0,
        tiempo_estimado_min = null,
        creado_en = null,
        entregado_en = null,
    })
    {
        this.id_pedido = id_pedido;
        this.id_cliente = id_cliente;
        this.id_restaurante = id_restaurante;
        this.id_repartidor = id_repartidor;
        this.estado = estado;
        this.lineas = [...lineas];
        this.gastos_envio = Number(gastos_envio);
        this.importe_total = Number(importe_total);
        this.metodo_pago = metodo_pago;
        this.codigo_promo = codigo_promo;
        this.pin_entrega = pin_entrega;
        this.distancia_km = distancia_km;
        this.tiempo_estimado_min = tiempo_estimado_min;
        this.creado_en = creado_en;
        this.entregado_en = entregado_en;
    }

    calcularSubtotal()
    {
        return this.lineas.reduce(
            (acc, l) => acc + Number(l.precio || 0) * Number(l.cantidad || 1),
            0,
        );
    }
}

module.exports = {
    Pedido,
    GASTOS_ENVIO_BASE
};