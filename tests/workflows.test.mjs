// Prueba el código que está DENTRO de los JSON exportados. Correr: node --test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const cargar = (nombre) => JSON.parse(readFileSync(new URL(`../workflows/${nombre}.json`, import.meta.url), "utf8"));
const codigo = (flujo, nodo) => cargar(flujo).nodes.find((n) => n.name === nodo).parameters.jsCode;
const correr = (js, items) =>
  new Function("$input", js)({ first: () => ({ json: items[0] }), all: () => items.map((json) => ({ json })) })[0].json;

const clasificar = (body) => correr(codigo("consultas", "Validar y clasificar"), [{ body }]);
const base = { nombre: "Ana", contacto: "ana@example.com" };

for (const [mensaje, tipo] of [
  ["Hola, quiero encargar dos docenas de medialunas", "pedido"],
  ["Necesito reservar una torta", "pedido"],
  ["¿Hasta qué hora abren los domingos?", "consulta"],
  ["¿Cuánto sale la docena de facturas?", "consulta"],
  ["¿Tienen pan sin TACC?", "consulta"],
  ["El pan estaba QUEMADO", "reclamo"],
  ["Mi pedido nunca llegó", "reclamo"],
  ["Quiero encargar de nuevo, pero la última vez faltaban facturas", "reclamo"],
]) {
  test(`${tipo}: ${mensaje}`, () => assert.equal(clasificar({ ...base, mensaje }).tipo, tipo));
}

test("rechaza datos faltantes, de otro tipo o demasiado largos", () => {
  for (const body of [{}, { ...base, mensaje: "   " }, { ...base, mensaje: 5 }, { ...base, mensaje: "a".repeat(2001) }]) {
    assert.equal(clasificar(body).valido, false);
  }
});

test("el resumen cuenta la semana y los pendientes", () => {
  const hoy = new Date().toLocaleString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
  const { asunto, texto } = correr(codigo("resumen-semanal", "Armar resumen"), [
    { Fecha: hoy, Tipo: "pedido", Estado: "Pendiente" },
    { Fecha: hoy, Tipo: "reclamo", Estado: "Resuelto" },
    { Fecha: "2020-01-01 10:00:00", Tipo: "consulta", Estado: "pendiente " },
  ]);
  assert.equal(asunto, "Resumen semanal: 2 consultas");
  assert.match(texto, /Pedidos: 1\nConsultas: 0\nReclamos: 1\nTotal: 2/);
  assert.match(texto, /Siguen pendientes \(todas las fechas\): 2/);
});

test("con la planilla vacía manda ceros", () => {
  assert.equal(correr(codigo("resumen-semanal", "Armar resumen"), [{}]).asunto, "Resumen semanal: 0 consultas");
});

test("los JSON no traen credenciales ni mails", () => {
  for (const flujo of ["consultas", "resumen-semanal"]) {
    const texto = JSON.stringify(cargar(flujo));
    assert.doesNotMatch(texto, /"credentials"|[\w.+-]+@[\w-]+\.\w+/);
  }
});
