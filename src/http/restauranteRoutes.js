const express = require('express');

/**
 * Rutas HTTP para la gestión de restaurantes (HU-04).
 *
 * @param {import('../services/RestauranteServicio').RestauranteServicio} service
 * @returns {import('express').Router}
 */
function createRestauranteRoutes(service)
{
    const routes = express.Router();

    routes.post('/:id/pause', (req, res) =>
    {
        const
        {
            duracionMinutos
        } = req.body ||
        {};
        const resultado = service.pausarRecepcion(req.params.id, duracionMinutos);
        res.status(200).json(resultado);
    });

    return routes;
}

module.exports = {
    createRestauranteRoutes
};