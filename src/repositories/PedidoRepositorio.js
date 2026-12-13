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

class PedidoRepositorio extends InMemoryRepository
{
    save(pedido)
    {
        const entidad = pedido instanceof Pedido ? pedido : new Pedido(pedido);
        if (entidad.id === undefined && entidad.id_pedido !== undefined)
        {
            entidad.id = entidad.id_pedido;
        }
        return super.save(entidad);
    }

    findByCliente(idCliente)
    {
        return this.findAll((pedido) => pedido.id_cliente === idCliente);
    }

    esPrimerPedido(idCliente)
    {
        return this.findByCliente(idCliente).length === 0;
    }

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