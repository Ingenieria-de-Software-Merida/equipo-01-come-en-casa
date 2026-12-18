const express = require('express');

/**
 * Rutas HTTP para gestionar la disponibilidad
 * de los repartidores (HU-11).
 */
function createRepartidorRoutes(service)
{
    const routes = express.Router();

    routes.patch('/:id/availability', (req, res) =>
    {
        const disponible = req.body?.disponible;

        const repartidor = service.cambiarDisponibilidad(
            req.params.id,
            disponible
        );

        res.status(200).json(repartidor);
    });

    return routes;
}

module.exports = {
    createRepartidorRoutes
};