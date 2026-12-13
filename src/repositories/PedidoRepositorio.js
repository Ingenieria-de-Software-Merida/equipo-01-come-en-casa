const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Pedido
} = require('../domain/Pedido');
const
{
    BusinessRuleError
} = require('../domain/BusinessRuleError');

/**
 * Repositorio en memoria de pedidos indexado por id_pedido.
 */
class PedidoRepositorio extends InMemoryRepository
{
    /** @param {Pedido|object} pedido @returns {Pedido} */
    save(pedido)
    {
        const entidad = pedido instanceof Pedido ? pedido : new Pedido(pedido);
        if (entidad.id === undefined && entidad.id_pedido !== undefined)
        {
            entidad.id = entidad.id_pedido;
        }
        return super.save(entidad);
    }

    /** @param {string} idCliente @returns {Array<Pedido>} */
    findByCliente(idCliente)
    {
        return this.findAll((pedido) => pedido.id_cliente === idCliente);
    }

    /** @param {string} idCliente @returns {boolean} */
    esPrimerPedido(idCliente)
    {
        return this.findByCliente(idCliente).length === 0;
    }

    /** @param {string} pedidoId @param {string} estado @returns {Pedido} */
    actualizarEstado(pedidoId, estado)
    {
        const pedido = this.findById(pedidoId);
        if (!pedido)
        {
            throw new BusinessRuleError(404, 'Pedido no encontrado');
        }
        pedido.estado = estado;
        return this.save(pedido);
    }
}

module.exports = {
    PedidoRepositorio
};