const express = require('express');

/**
 * Rutas HTTP para la gestión de ofertas y asignación de reparto (HU-12 y HU-13).
 *
 * @param {import('../services/RepartoServicio').RepartoServicio} service
 * @returns {import('express').Router}
 */
function createRepartoRoutes(service)
{
    const routes = express.Router();

    routes.post('/assign', (req, res) =>
    {
        const idPedido = req.body && req.body.id_pedido;
        const oferta = service.asignarPedido(idPedido);
        res.status(200).json(oferta);
    });

    routes.post('/:id/accept', (req, res) =>
    {
        const resultado = service.aceptarOferta(req.params.id, req.body ||
        {});
        res.status(200).json(resultado);
    });

    // Confirmamos la entrega mediante el PIN (HU-15)
    routes.post('/:id/confirm', (req, res) =>
    {
        const resultado = service.confirmarEntrega(
            req.params.id, req.body ||
            {});
        res.status(200).json(resultado);
    });

    return routes;
}

module.exports = {
    createRepartoRoutes
};