const
{
    EstadoPedido
} = require("./estados");

const
{
    BusinessRuleError
} = require("./BusinessRuleError");

/** Gastos de envío base en euros. */
const GASTOS_ENVIO_BASE = 2.99;
/** Plazo de 5 minutos en milisegundos para que el restaurante responda (RN-12). */
const MARGEN_RESPUESTA_RESTAURANTE_MS = 5 * 60 * 1000;

/**
 * Entidad Pedido: gestiona líneas, importes y transiciones de estado del pedido (HU-07, HU-08).
 */
class Pedido
{
    /**
     * @param {object} params
     * @param {string} params.id_pedido
     * @param {string} params.id_cliente
     * @param {string} params.id_restaurante
     * @param {string|null} [params.id_repartidor=null]
     * @param {string} [params.estado="PENDIENTE_ACEPTACION"]
     * @param {Array<object>} [params.lineas=[]]
     * @param {number} [params.importe_total=0]
     * @param {number} [params.gastos_envio=2.99]
     * @param {string} params.metodo_pago
     * @param {string|null} [params.codigo_promo=null]
     * @param {string|null} [params.pin_entrega=null]
     * @param {number} [params.distancia_km=0]
     * @param {number|null} [params.tiempo_estimado_min=null]
     * @param {string|null} [params.creado_en=null]
     * @param {string|null} [params.entregado_en=null]
     */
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

    /** @returns {number} Subtotal de las líneas del pedido. */
    calcularSubtotal()
    {
        return this.lineas.reduce(
            (acc, l) => acc + Number(l.precio || 0) * Number(l.cantidad || 1),
            0,
        );
    }

    /** @param {Date|string} ahora @param {number} [margenMs] @returns {boolean} */
    estaExpiradoParaRestaurante(
        ahora,
        margenMs = MARGEN_RESPUESTA_RESTAURANTE_MS,
    )
    {
        if (!this.creado_en)
        {
            return false;
        }
        const transcurridoMs =
            new Date(ahora).getTime() - new Date(this.creado_en).getTime();
        return transcurridoMs > margenMs;
    }

    /** Cambia el estado de PENDIENTE_ACEPTACION a ACEPTADO. */
    aceptar()
    {
        if (this.estado !== EstadoPedido.PENDIENTE_ACEPTACION)
        {
            throw new BusinessRuleError(
                409,
                "El pedido ya no está pendiente de aceptación",
            );
        }
        this.estado = "ACEPTADO";
    }

    /** Cambia el estado de PENDIENTE_ACEPTACION a CANCELADO. */
    cancelar()
    {
        if (this.estado !== EstadoPedido.PENDIENTE_ACEPTACION)
        {
            throw new BusinessRuleError(409, 'El pedido ya no está pendiente de aceptación');
        }
        this.estado = EstadoPedido.CANCELADO;
    }

    // Confirma la entrega del pedido mediante el PIN (HU-15, RN-16).
    confirmarEntrega(pin, ahora)
    {
        // Comprobamos que el pedido se encuentra en reparto
        if (this.estado !== EstadoPedido.EN_REPARTO)
        {
            throw new BusinessRuleError(409,
                'El pedido no se encuentra en reparto');
        }

        // Comprobamos que el PIN tiene exactamente cuatro cifras
        if (typeof pin !== 'string' || pin.length !== 4 || !/^[0-9]{4}$/.test(pin))
        {
            throw new BusinessRuleError(400,
                'El PIN debe tener cuatro cifras');
        }

        // Comprobamos que el PIN coincide con el del pedido
        if (pin !== this.pin_entrega)
        {
            throw new BusinessRuleError(400,
                'El PIN introducido es incorrecto');
        }

        // Confirmamos la entrega y guardamos la fecha
        this.entregado_en = new Date(ahora).toISOString();
        this.estado = EstadoPedido.ENTREGADO;
    }
}

module.exports = {
    Pedido,
    GASTOS_ENVIO_BASE,
    MARGEN_RESPUESTA_RESTAURANTE_MS
};