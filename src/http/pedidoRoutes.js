const express = require('express');

/**
 * Rutas HTTP para la realización y pago de pedidos (HU-07).
 *
 * @param {import('../services/PedidoServicio').PedidoServicio} service
 * @returns {import('express').Router}
 */
function createPedidoRoutes(service)
{
    const routes = express.Router();

    routes.post('/', (req, res) =>
    {
        const pedido = service.crearPedido(req.body);
        res.status(201).json(pedido);
    });

    return routes;
}

module.exports = {
    createPedidoRoutes
};