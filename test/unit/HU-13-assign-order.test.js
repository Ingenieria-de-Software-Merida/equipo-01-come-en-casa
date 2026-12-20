const { fixedClock } = require('../../src/clock');
const { BusinessRuleError } = require('../../src/domain/BusinessRuleError');
const { EstadoPedido, EstadoReparto } = require('../../src/domain/estados');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { RepartoServicio } = require('../../src/services/RepartoServicio');

describe('HU-13 · Asignar o reasignar pedido (Pruebas unitarias)', () => {
    function buildContext({
        clockIso = '2026-12-15T12:00:00.000Z',
        pedido = {
            id_pedido: 'PED-10',
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            estado: EstadoPedido.EN_PREPARACION,
            importe_total: 25,
            creado_en: '2026-12-15T12:00:00.000Z',
        },
        repartidoresData = [
            {
                id_repartidor: 'REP-01',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 0,
                valoracion_media: 4.5,
                distancia_km: 1.2,
            },
            {
                id_repartidor: 'REP-02',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 0,
                valoracion_media: 4.8,
                distancia_km: 3.5,
            },
        ],
        repartosData = [],
        withPedidosRepo = true,
    } = {}) {
        const clock = fixedClock(clockIso);
        const pedidos = withPedidosRepo ? new PedidoRepositorio(pedido ? [pedido] : []) : null;
        const repartidores = new RepartidorRepositorio(repartidoresData);
        const repartos = new RepartoRepositorio(repartosData);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const servicio = new RepartoServicio({
            repartos,
            repartidores,
            pedidos,
            pasarelaPago,
            notificaciones,
            clock,
        });

        return { servicio, clock, pedidos, repartidores, repartos, pasarelaPago, notificaciones };
    }

    // --- Validaciones de entrada y estado ---

    test('HU-13 · 400 si falta id_pedido', () => {
        const { servicio } = buildContext();
        expect(() => servicio.asignarPedido({})).toThrow(BusinessRuleError);
        try {
            servicio.asignarPedido({});
        } catch (err) {
            expect(err.status).toBe(400);
        }
    });

    test('HU-13 · 404 si el repositorio de pedidos no está disponible o el pedido no existe', () => {
        const { servicio } = buildContext({ pedido: null });
        try {
            servicio.asignarPedido({ id_pedido: 'PED-NO-EXISTE' });
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(404);
        }
    });

    test('HU-13 · 409 si el pedido no está en EN_PREPARACION', () => {
        const { servicio } = buildContext({
            pedido: {
                id_pedido: 'PED-10',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.CANCELADO,
                importe_total: 25,
                creado_en: '2026-12-15T12:00:00.000Z',
            },
        });
        try {
            servicio.asignarPedido({ id_pedido: 'PED-10' });
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(409);
        }
    });

    // --- CA1: Ordenación y selección ---

    test('HU-13 CA1 · Selecciona menor distancia cuando empatan en prioridad', () => {
        const { servicio } = buildContext();
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-01');
        expect(oferta.estado).toBe(EstadoReparto.OFERTADO);
    });

    test('HU-13 CA1 · Prioriza mayor prioridad aunque tenga mayor distancia', () => {
        const { servicio } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-VIP', disponible: true, prioridad: 5, rechazos_consecutivos: 0, valoracion_media: 4.0, distancia_km: 6.0 },
                { id_repartidor: 'REP-CERCA', disponible: true, prioridad: 2, rechazos_consecutivos: 0, valoracion_media: 5.0, distancia_km: 0.5 },
            ],
        });
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-VIP');
    });

    test('HU-13 CA1 · Desempata por mayor valoración media a igualdad de distancia y prioridad', () => {
        const { servicio } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-A', disponible: true, prioridad: 3, rechazos_consecutivos: 0, valoracion_media: 4.2, distancia_km: 2.0 },
                { id_repartidor: 'REP-B', disponible: true, prioridad: 3, rechazos_consecutivos: 0, valoracion_media: 4.9, distancia_km: 2.0 },
            ],
        });
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-B');
    });

    test('HU-13 CA1 · Desempata por menor acumulado de rechazos si empatan distancia, prioridad y valoración', () => {
        const { servicio } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-MAS', disponible: true, prioridad: 3, rechazos_consecutivos: 3, valoracion_media: 4.5, distancia_km: 2.0 },
                { id_repartidor: 'REP-MENOS', disponible: true, prioridad: 3, rechazos_consecutivos: 1, valoracion_media: 4.5, distancia_km: 2.0 },
            ],
        });
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-MENOS');
    });

    test('HU-13 CA1 · Excluye repartidores con disponible: false', () => {
        const { servicio } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-OFF', disponible: false, prioridad: 5, rechazos_consecutivos: 0, valoracion_media: 5.0, distancia_km: 0.2 },
                { id_repartidor: 'REP-ON', disponible: true, prioridad: 1, rechazos_consecutivos: 0, valoracion_media: 4.0, distancia_km: 4.0 },
            ],
        });
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-ON');
    });

    test('HU-13 CA1 · Excluye repartidores con oferta RECHAZADA o EXPIRADA al reasignar', () => {
        const { servicio } = buildContext({
            repartosData: [
                { id_reparto: 'R-1', id_pedido: 'PED-10', id_repartidor: 'REP-01', estado: EstadoReparto.EXPIRADO },
            ],
        });
        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });
        expect(oferta.id_repartidor).toBe('REP-02');
    });

    // --- CA2: Penalización tras más de 5 rechazos consecutivos ---

    test.each([
        [0, 3, false],
        [4, 3, false],
        [5, 2, true],
    ])(
        'HU-13 CA2 · Con %i rechazos previos, prioridad final %i y reducida=%s',
        (rechazosPrevios, prioridadEsperada, reducidaEsperada) => {
            const { servicio, repartidores } = buildContext({
                repartidoresData: [
                    { id_repartidor: 'REP-01', disponible: true, prioridad: 3, rechazos_consecutivos: rechazosPrevios, valoracion_media: 4.5, distancia_km: 1.0 },
                ],
            });

            const res = servicio.registrarRechazoReparto('REP-01');
            expect(repartidores.findById('REP-01').prioridad).toBe(prioridadEsperada);
            expect(res.prioridadReducida).toBe(reducidaEsperada);
        }
    );

    test('HU-13 CA2 · La prioridad nunca baja de 1', () => {
        const { servicio, repartidores } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-01', disponible: true, prioridad: 1, rechazos_consecutivos: 8, valoracion_media: 4.0, distancia_km: 1.0 },
            ],
        });

        servicio.registrarRechazoReparto('REP-01');
        expect(repartidores.findById('REP-01').prioridad).toBe(1);
    });

    test('HU-13 CA2 · 404 si el repartidor no existe al registrar rechazo', () => {
        const { servicio } = buildContext();
        try {
            servicio.registrarRechazoReparto('REP-NO-EXISTE');
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(404);
        }
    });

    // --- CA3: Cancelación, reembolso y notificaciones ---

    test('HU-13 CA3 · Sin repartidores antes de 15 min no cancela ni reembolsa', () => {
        const { servicio, clock, pedidos, pasarelaPago } = buildContext({ repartidoresData: [] });
        clock.advanceSeconds(5 * 60);

        try {
            servicio.asignarPedido({ id_pedido: 'PED-10' });
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(409);
        }
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.EN_PREPARACION);
        expect(pasarelaPago.reembolsos).toHaveLength(0);
    });

    test('HU-13 CA3 · Sin repartidores tras 15 min cancela, reembolsa y notifica a cliente y restaurante', () => {
        const { servicio, clock, pedidos, pasarelaPago, notificaciones } = buildContext({ repartidoresData: [] });
        clock.advanceSeconds(15 * 60);

        try {
            servicio.asignarPedido({ id_pedido: 'PED-10' });
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(409);
        }
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
        expect(notificaciones.enviadas.length).toBeGreaterThanOrEqual(2);
    });

    test('HU-13 CA3 · Si todos los repartidores rechazaron, cancela, reembolsa y notifica', () => {
        const { servicio, pedidos, pasarelaPago, notificaciones } = buildContext({
            repartidoresData: [
                { id_repartidor: 'REP-01', disponible: true, prioridad: 2, rechazos_consecutivos: 0, valoracion_media: 4.5, distancia_km: 1.0 },
            ],
            repartosData: [
                { id_reparto: 'R-1', id_pedido: 'PED-10', id_repartidor: 'REP-01', estado: EstadoReparto.RECHAZADO },
            ],
        });

        try {
            servicio.asignarPedido({ id_pedido: 'PED-10' });
            throw new Error('Debía lanzar BusinessRuleError');
        } catch (err) {
            expect(err).toBeInstanceOf(BusinessRuleError);
            expect(err.status).toBe(409);
        }
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
        expect(notificaciones.enviadas.length).toBeGreaterThanOrEqual(1);
    });
});
