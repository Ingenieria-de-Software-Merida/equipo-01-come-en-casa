const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');
const
{
    Valoracion
} = require('../domain/Valoracion');
const
{
    EstadoPedido
} = require('../domain/estados');

/**
 * Servicio de aplicación para crear y modificar valoraciones y propinas (HU-16).
 */
class ValoracionServicio
{
    /**
     * @param {object} deps
     * @param {import("../repositories/ValoracionRepositorio").ValoracionRepositorio} deps.valoraciones
     * @param {import("../repositories/PedidoRepositorio").PedidoRepositorio} deps.pedidos
     * @param {import("../repositories/RepartidorRepositorio").RepartidorRepositorio|null} [deps.repartidores=null]
     * @param {{ now: () => Date, nowIso: () => string }} deps.clock
     */
    constructor(
    {
        valoraciones,
        pedidos,
        repartidores = null,
        clock
    })
    {
        this.valoraciones = valoraciones;
        this.pedidos = pedidos;
        this.repartidores = repartidores;
        this.clock = clock;
    }

    /** Crea una valoración de 1 a 5 estrellas e ingresa la propina al repartidor (RN-17). @param {object} datos @returns {Valoracion} */
    crearValoracion(datos)
    {
        const
        {
            id_pedido,
            id_cliente,
            puntuacion_restaurante,
            puntuacion_repartidor,
            propina = 0,
            comentario = '',
        } = datos ||
        {};

        if (!id_pedido || !id_cliente)
        {
            throw new BusinessRuleError(400, 'Faltan datos obligatorios para valorar el pedido');
        }

        this._validarPuntuacion(puntuacion_restaurante);
        this._validarPuntuacion(puntuacion_repartidor);

        if (typeof propina !== 'number' || Number.isNaN(propina) || propina < 0)
        {
            throw new BusinessRuleError(400, 'La propina no puede ser negativa');
        }

        const pedido = this.pedidos.findById(id_pedido);
        if (!pedido)
        {
            throw new BusinessRuleError(404, 'Pedido no encontrado');
        }

        if (pedido.id_cliente !== id_cliente)
        {
            throw new BusinessRuleError(409, 'El pedido no pertenece al cliente indicado');
        }

        if (pedido.estado !== EstadoPedido.ENTREGADO)
        {
            throw new BusinessRuleError(409, 'Solo se pueden valorar pedidos entregados');
        }

        if (this.valoraciones.findByPedido(id_pedido))
        {
            throw new BusinessRuleError(409, 'El pedido ya ha sido valorado');
        }

        const ahora = this.clock.now();
        const idValoracion = `VAL-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const valoracion = new Valoracion(
        {
            id_valoracion: idValoracion,
            id_pedido,
            id_cliente,
            id_restaurante: pedido.id_restaurante,
            id_repartidor: pedido.id_repartidor,
            puntuacion_restaurante,
            puntuacion_repartidor,
            propina,
            comentario,
            entregado_en: pedido.entregado_en || new Date(ahora).toISOString(),
            creado_en: new Date(ahora).toISOString(),
        });

        this.valoraciones.save(valoracion);

        if (propina > 0 && pedido.id_repartidor && this.repartidores)
        {
            const repartidor = this.repartidores.findById(pedido.id_repartidor);
            if (repartidor)
            {
                repartidor.propinas_recibidas = Number(repartidor.propinas_recibidas || 0) + propina;
                this.repartidores.save(repartidor);
            }
        }

        return valoracion;
    }

    /** Modifica una valoración dentro de las 24 h posteriores a la entrega (RN-17). @param {string} idValoracion @param {object} datos @returns {Valoracion} */
    modificarValoracion(idValoracion, datos)
    {
        const
        {
            id_cliente,
            puntuacion_restaurante,
            puntuacion_repartidor,
            comentario,
        } = datos ||
        {};

        const valoracion = this.valoraciones.findById(idValoracion);
        if (!valoracion)
        {
            throw new BusinessRuleError(404, 'Valoración no encontrada');
        }

        if (id_cliente && valoracion.id_cliente !== id_cliente)
        {
            throw new BusinessRuleError(409, 'La valoración no pertenece al cliente indicado');
        }

        const ahora = this.clock.now();
        if (!valoracion.esModificable(ahora))
        {
            throw new BusinessRuleError(
                409,
                'El plazo de 24 horas para modificar la valoración ha expirado',
            );
        }

        if (puntuacion_restaurante !== undefined)
        {
            this._validarPuntuacion(puntuacion_restaurante);
            valoracion.puntuacion_restaurante = Number(puntuacion_restaurante);
        }

        if (puntuacion_repartidor !== undefined)
        {
            this._validarPuntuacion(puntuacion_repartidor);
            valoracion.puntuacion_repartidor = Number(puntuacion_repartidor);
        }

        if (comentario !== undefined)
        {
            valoracion.comentario = comentario;
        }

        valoracion.actualizado_en = new Date(ahora).toISOString();
        return this.valoraciones.save(valoracion);
    }

    /** @param {number} puntuacion */
    _validarPuntuacion(puntuacion)
    {
        if (
            typeof puntuacion !== 'number' ||
            Number.isNaN(puntuacion) ||
            puntuacion < 1 ||
            puntuacion > 5
        )
        {
            throw new BusinessRuleError(400, 'La puntuación debe estar entre 1 y 5 estrellas');
        }
    }
}

module.exports = {
    ValoracionServicio
};