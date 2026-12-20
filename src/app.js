const
{
    ValoracionRepositorio
} = require('./repositories/ValoracionRepositorio');
const
{
    ValoracionServicio
} = require('./services/ValoracionServicio');
const
{
    createValoracionRoutes
} = require('./http/valoracionRoutes');
const
{
    RestauranteRepositorio
} = require('./repositories/RestauranteRepositorio');
const
{
    RestauranteServicio
} = require('./services/RestauranteServicio');
const
{
    createRestauranteRoutes
} = require('./http/restauranteRoutes');
const
{
    PedidoRepositorio
} = require('./repositories/PedidoRepositorio');
const
{
    PromocionRepositorio
} = require('./repositories/PromocionRepositorio');
const
{
    InMemoryPasarelaPago
} = require('./services/InMemoryPasarelaPago');
const
{
    InMemoryNotificaciones
} = require('./services/InMemoryNotificaciones');
const
{
    PedidoServicio
} = require('./services/PedidoServicio');
const
{
    createPedidoRoutes
} = require('./http/pedidoRoutes');
const express = require('express');
const
{
    BusinessRuleError
} = require('./domain/BusinessRuleError');
const
{
    InMemoryRepository
} = require('./repositories/InMemoryRepository');
const
{
    RepartoRepositorio
} = require('./repositories/RepartoRepositorio');
const
{
    RepartidorRepositorio
} = require('./repositories/RepartidorRepositorio');
const
{
    systemClock
} = require('./clock');
const
{
    RepartoServicio
} = require('./services/RepartoServicio');
const
{
    createRepartoRoutes
} = require('./http/repartoRoutes');
const
{
    RepartidorServicio
} = require('./services/RepartidorServicio');
const
{
    createRepartidorRoutes
} = require('./http/repartidorRoutes');

const
{
    AltaRestauranteServicio
} = require('./services/AltaRestauranteServicio');

const
{
    createAltaRestauranteRoutes
} = require('./http/altaRestauranteRoutes');

/**
 * Crea la aplicación Express sin ponerla en marcha.
 * Así las pruebas HTTP la reciben con sus propios datos y la usan con Supertest
 * sin abrir ningún puerto.
 *
 * @param {object} dependencies Repositorios en memoria, reloj y servicios externos
 *   que necesitan las rutas de cada historia.
 * @returns {import('express').Express} La aplicación, lista para escuchar o para probar.
 */
function createApp(dependencies = {})
{
    const app = express();
    app.use(express.json());

    const deps = {
        ...dependencies,
        clientes: dependencies.clientes || new InMemoryRepository(),
        restaurantes: dependencies.restaurantes || new RestauranteRepositorio(),
        platos: dependencies.platos || new InMemoryRepository(),
        promociones: dependencies.promociones || new PromocionRepositorio(),
        repartidores: dependencies.repartidores || new RepartidorRepositorio(),
        pedidos: dependencies.pedidos || new PedidoRepositorio(),
        repartos: dependencies.repartos || new RepartoRepositorio(),
        pasarelaPago: dependencies.pasarelaPago || new InMemoryPasarelaPago(),
        notificaciones: dependencies.notificaciones || new InMemoryNotificaciones(),
        valoraciones: dependencies.valoraciones || new ValoracionRepositorio(),
        clock: dependencies.clock || systemClock,
    };
    app.locals.dependencies = deps;

    // Rutas de cada historia (capa http): se crea su servicio con sus dependencias y se
    // montan sus rutas.

    const repartoServicio = new RepartoServicio(
    {
        repartos: deps.repartos,
        repartidores: deps.repartidores,
        pedidos: deps.pedidos,
        pasarelaPago: deps.pasarelaPago,
        notificaciones: deps.notificaciones,
        clock: deps.clock,
    });

    app.use('/deliveries', createRepartoRoutes(repartoServicio));

    const repartidorServicio = new RepartidorServicio(
    {
        repartidores: deps.repartidores,
    });

    app.use('/drivers', createRepartidorRoutes(repartidorServicio));
    const pedidoServicio = new PedidoServicio(
    {
        pedidos: deps.pedidos,
        restaurantes: deps.restaurantes,
        platos: deps.platos,
        promociones: deps.promociones,
        pasarelaPago: deps.pasarelaPago,
        notificaciones: deps.notificaciones,
        clock: deps.clock,
    });

    app.use('/orders', createPedidoRoutes(pedidoServicio));

    const restauranteServicio = new RestauranteServicio(
    {
        restaurantes: deps.restaurantes,
        clock: deps.clock,
    });

    app.use('/restaurants', createRestauranteRoutes(restauranteServicio));

    const altaRestauranteServicio = new AltaRestauranteServicio(
    {
        restaurantes: deps.restaurantes,
        notificaciones: deps.notificaciones,
    });

    app.use('/restaurants', createAltaRestauranteRoutes(altaRestauranteServicio));

    const valoracionServicio = new ValoracionServicio(
    {
        valoraciones: deps.valoraciones,
        pedidos: deps.pedidos,
        repartidores: deps.repartidores,
        clock: deps.clock,
    });

    app.use('/ratings', createValoracionRoutes(valoracionServicio));

    if (typeof dependencies.registerRoutes === 'function')
    {
        dependencies.registerRoutes(app, deps);
    }

    app.use((req, res) =>
    {
        res.status(404).json(
        {
            reason: `No existe ${req.method} ${req.path}`
        });
    });

    // Convierte los errores en respuestas: un BusinessRuleError lleva su código y su motivo.
    // eslint-disable-next-line no-unused-vars
    app.use((error, req, res, next) =>
    {
        if (error instanceof BusinessRuleError)
        {
            res.status(error.status || 400).json(
            {
                reason: error.message
            });
        }
        else if (error.type === 'entity.parse.failed')
        {
            res.status(400).json(
            {
                reason: 'El cuerpo de la petición no es JSON válido'
            });
        }
        else
        {
            console.error(error);
            res.status(500).json(
            {
                reason: 'Error interno del servidor'
            });
        }
    });

    return app;
}

module.exports = {
    createApp
};