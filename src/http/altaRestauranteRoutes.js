const express = require('express');

function createAltaRestauranteRoutes(service)
{
    const routes = express.Router();

    routes.post('/', (req, res) =>
    {
        const solicitud = service.solicitarAlta(req.body);

        res.status(201).json(solicitud);
    });

    return routes;
}

module.exports = {
    createAltaRestauranteRoutes
};