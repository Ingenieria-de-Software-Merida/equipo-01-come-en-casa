const express = require('express');

/**
 * Rutas HTTP para la gestión de ofertas de reparto (HU-12).
 *
 * @param {import('../services/RepartoServicio').RepartoServicio} service
 * @returns {import('express').Router}
 */
function createRepartoRoutes(service)
{
    const routes = express.Router();

    routes.post('/:id/accept', (req, res) =>
    {
        const resultado = service.aceptarOferta(req.params.id, req.body ||
        {});
        res.status(200).json(resultado);
    });

    return routes;
}

module.exports = {
    createRepartoRoutes
};