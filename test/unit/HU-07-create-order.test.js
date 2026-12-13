const { PedidoServicio } = require('../../src/services/PedidoServicio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { PromocionRepositorio } = require('../../src/repositories/PromocionRepositorio');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { fixedClock } = require('../../src/clock');
const { MetodoPago, EstadoPedido } = require('../../src/domain/estados');

describe('HU-07 · Realizar y pagar pedido (Pruebas unitarias)', () => {
    function buildServicio(horaIso = '2026-12-12T22:00:00.000Z', pedidosIniciales = [])
    {
        const clock = fixedClock(horaIso);
        const pedidos = new PedidoRepositorio(pedidosIniciales);
        const restaurantes = new InMemoryRepository([
            {
                id: 'RES-01',
                id_restaurante: 'RES-01',
                nombre: 'Casa Pepe',
                horario_cierre: '23:00',
                margen_cierre_min: 15,
            },
        ]);
        const platos = new InMemoryRepository([
            { id: 'PLT-01', id_plato: 'PLT-01', precio: 20, tiempo_preparacion_min: 15 },
            { id: 'PLT-02', id_plato: 'PLT-02', precio: 20.01, tiempo_preparacion_min: 25 },
        ]);
        const promociones = new PromocionRepositorio([
            { codigo: 'PROMO10', descuento_porcentaje: 10, activa: true },
            { codigo: 'ENVIOGRATIS', envio_gratis: true, activa: true },
        ]);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const servicio = new PedidoServicio({
            pedidos,
            restaurantes,
            platos,
            promociones,
            pasarelaPago,
            notificaciones,
            clock,
        });

        return { servicio, pedidos, pasarelaPago, notificaciones };
    }

    test('HU-07 CA1 · Calcula Tentrega = Tcocina + (D / 20) * 60, cobra y notifica al restaurante', () => {
        const { servicio, pasarelaPago, notificaciones } = buildServicio();

        const pedido = servicio.crearPedido({
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            lineas: [
                { id_plato: 'PLT-01', cantidad: 1 },
                { id_plato: 'PLT-02', cantidad: 1 },
            ],
            metodo_pago: MetodoPago.TARJETA,
            distancia_km: 4,
        });

        // maxTcocina = 25 min, D = 4 km -> (4 / 20) * 60 = 12 min -> Tentrega = 37 min
        expect(pedido.tiempo_estimado_min).toBe(37);
        expect(pedido.estado).toBe(EstadoPedido.PENDIENTE_ACEPTACION);
        expect(pasarelaPago.cobros).toHaveLength(1);
        expect(notificaciones.enviadas).toHaveLength(1);
    });

    test.each([
        [40.0, true, null],
        [40.01, false, 'Los pagos en mano no pueden exceder los 40 €'],
    ])('HU-07 CA2 (RN-09) · Pago en efectivo de %s € -> permitido=%s', (precio, permitido, motivo) => {
        // Cliente con pedido previo para que no aplique envío gratis de primer pedido si no hace falta
        const { servicio } = buildServicio('2026-12-12T22:00:00.000Z', [
            { id_pedido: 'PED-OLD', id_cliente: 'CLI-01', id_restaurante: 'RES-01' },
        ]);

        const payload = {
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            lineas: [{ id_plato: 'CUSTOM', precio, cantidad: 1, tiempo_preparacion_min: 10 }],
            metodo_pago: MetodoPago.EFECTIVO,
            codigo_promo: 'ENVIOGRATIS',
        };

        if(permitido)
        {
            const pedido = servicio.crearPedido(payload);
            expect(pedido.importe_total).toBe(40);
        }
        else
        {
            expect(() => servicio.crearPedido(payload)).toThrow(motivo);
        }
    });

    test.each([
        [['PROMO10'], true, null],
        [['PROMO10', 'ENVIOGRATIS'], false, 'Solo se autoriza una promoción por pedido'],
    ])('HU-07 CA3 (RN-10/11) · Promociones %j -> permitido=%s', (codigos, permitido, motivo) => {
        const { servicio } = buildServicio('2026-12-12T22:00:00.000Z', [
            { id_pedido: 'PED-OLD', id_cliente: 'CLI-01', id_restaurante: 'RES-01' },
        ]);

        const payload = {
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            lineas: [{ id_plato: 'PLT-01', cantidad: 1 }],
            metodo_pago: MetodoPago.BIZUM,
            codigos_promo: codigos,
        };

        if(permitido)
        {
            const pedido = servicio.crearPedido(payload);
            expect(pedido.codigo_promo).toBe('PROMO10');
        }
        else
        {
            expect(() => servicio.crearPedido(payload)).toThrow(motivo);
        }
    });

    test.each([
        ['2026-12-12T22:45:00.000Z', true, null],
        ['2026-12-12T22:46:00.000Z', false, 'No se aceptan pedidos por cierre inminente de cocina'],
    ])('HU-07 CA4 (RN-08) · Hora %s (cierre 23:00, margen 15 min) -> permitido=%s', (horaIso, permitido, motivo) => {
        const { servicio } = buildServicio(horaIso);

        const payload = {
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            lineas: [{ id_plato: 'PLT-01', cantidad: 1 }],
            metodo_pago: MetodoPago.TARJETA,
        };

        if(permitido)
        {
            const pedido = servicio.crearPedido(payload);
            expect(pedido.estado).toBe(EstadoPedido.PENDIENTE_ACEPTACION);
        }
        else
        {
            expect(() => servicio.crearPedido(payload)).toThrow(motivo);
        }
    });
});
