const fs = require('fs');
const path = require('path');

describe('Común · Datos precargados (data/preloaded.json)', () => {
    const filePath = path.join(__dirname, '..', '..', 'data', 'preloaded.json');
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    test('Común · incluye las colecciones principales del SDD 3.1', () => {
        expect(Array.isArray(data.clientes)).toBe(true);
        expect(Array.isArray(data.restaurantes)).toBe(true);
        expect(Array.isArray(data.platos)).toBe(true);
        expect(Array.isArray(data.repartidores)).toBe(true);
        expect(Array.isArray(data.pedidos)).toBe(true);
        expect(Array.isArray(data.promociones)).toBe(true);
        expect(Array.isArray(data.repartos)).toBe(true);
        expect(Array.isArray(data.valoraciones)).toBe(true);
    });

    test('Común · dispone de casos de éxito y rechazo para las 5 historias del MVP', () => {
        // HU-07: cliente con primer pedido disponible y platos para probar <= 40 € y > 40 €
        expect(data.clientes.some((c) => c.primer_pedido_usado === false)).toBe(true);
        expect(data.platos.length).toBeGreaterThanOrEqual(3);

        // HU-04: restaurante disponible para pausar y otro ya pausado
        expect(data.restaurantes.some((r) => r.pausa_hasta === null)).toBe(true);
        expect(data.restaurantes.some((r) => r.pausa_hasta !== null)).toBe(true);

        // HU-08: pedidos en estado PENDIENTE_ACEPTACION
        const pendientes = data.pedidos.filter((p) => p.estado === 'PENDIENTE_ACEPTACION');
        expect(pendientes.length).toBeGreaterThanOrEqual(2);

        // HU-12: repartidores disponibles (uno cerca del límite de 5 rechazos) y ofertas activas
        expect(data.repartidores.some((rep) => rep.rechazos_consecutivos === 5)).toBe(true);
        expect(data.repartos.length).toBeGreaterThanOrEqual(2);

        // HU-16: pedidos entregados para valorar y editar dentro/fuera de 24 h
        const entregados = data.pedidos.filter((p) => p.estado === 'ENTREGADO');
        expect(entregados.length).toBeGreaterThanOrEqual(2);
        expect(data.valoraciones.length).toBeGreaterThanOrEqual(1);
    });
});