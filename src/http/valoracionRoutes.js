const express = require('express');

/**
 * Rutas HTTP para valoraciones y propinas (HU-16).
 *
 * @param {import('../services/ValoracionServicio').ValoracionServicio} service
 * @returns {import('express').Router}
 */
function createValoracionRoutes(service)
{
    const routes = express.Router();

    routes.post('/', (req, res) =>
    {
        const valoracion = service.crearValoracion(req.body);
        res.status(201).json(valoracion);
    });

    routes.patch('/:id', (req, res) =>
    {
        const valoracion = service.modificarValoracion(req.params.id, req.body);
        res.status(200).json(valoracion);
    });

    return routes;
}

module.exports = {
    createValoracionRoutes
};