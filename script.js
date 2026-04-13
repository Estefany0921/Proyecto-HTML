let servidores = [];
let servidoresEnRiesgo = [];

let graficoEstados = null;
let graficoTemperaturas = null;

document.getElementById("btnGenerar").addEventListener("click", generarDatos);
document.getElementById("btnAnalizar").addEventListener("click", analizarDatos);

function crearGeneradorSeed(seed) {
  let valor = seed % 2147483647;
  if (valor <= 0) valor += 2147483646;

  return function () {
    valor = (valor * 16807) % 2147483647;
    return (valor - 1) / 2147483646;
  };
}

function numeroEnteroAleatorio(generador, minimo, maximo) {
  return Math.floor(generador() * (maximo - minimo + 1)) + minimo;
}

function generarDatos() {
  const nombreTecnico = document.getElementById("nombreTecnico").value.trim();
  const cantidad = parseInt(document.getElementById("cantidad").value);
  const semilla = parseInt(document.getElementById("semilla").value);

  if (!nombreTecnico) {
    alert("Ingresa el nombre del técnico.");
    return;
  }

  if (isNaN(cantidad) || cantidad <= 0) {
    alert("El número de servidores debe ser mayor a 0.");
    return;
  }

  if (isNaN(semilla)) {
    alert("La seed debe ser un número válido.");
    return;
  }

  const aleatorio = crearGeneradorSeed(semilla);

  servidores = [];
  servidoresEnRiesgo = [];

  for (let i = 0; i < cantidad; i++) {
    const id = "Servidor_" + (i + 1);
    const carga = numeroEnteroAleatorio(aleatorio, 0, 100);
    const consumoEnergia = numeroEnteroAleatorio(aleatorio, 150, 500);
    const temperatura = numeroEnteroAleatorio(aleatorio, 40, 120);

    servidores.push({
      id: id,
      carga: carga,
      consumoEnergia: consumoEnergia,
      temperatura: temperatura,
      excesoEnergia: 0,
      estado: "",
      procesosRestantes: "Estable"
    });
  }

  renderizarTablaInicial();
  limpiarMetricas();
  limpiarReporte();
  destruirGraficos();

  alert("Datos generados correctamente.");
}

function analizarDatos() {
  if (servidores.length === 0) {
    alert("Primero debes generar los datos.");
    return;
  }

  servidoresEnRiesgo = [];

  let conteoOk = 0;
  let conteoAdvertencia = 0;
  let conteoCritico = 0;

  let sumaCpu = 0;
  let temperaturaMaxima = -Infinity;

  for (let i = 0; i < servidores.length; i++) {
    let servidor = servidores[i];

    let temp = servidor.temperatura;
    let carga = servidor.carga;
    let ce = servidor.consumoEnergia;
    let temp2 = 0;

    if (ce > 400) {
      servidor.excesoEnergia = ce - 400;
    } else {
      servidor.excesoEnergia = 0;
    }

    if (temp > 75 && carga > 80) {
      servidor.estado = "CRÍTICO";
      temp2 = temp;
      conteoCritico++;
    } else if (temp > 75) {
      servidor.estado = "ADVERTENCIA";
      temp2 = temp;
      conteoAdvertencia++;
    } else if (carga > 80) {
      servidor.estado = "ADVERTENCIA";
      temp2 = temp;
      conteoAdvertencia++;
    } else {
      servidor.estado = "OK";
      conteoOk++;
    }

    if (carga >= 90) {
      let porcentajeFaltante = 100 - carga;
      let procesos = Math.ceil(porcentajeFaltante / 2);
      servidor.procesosRestantes = procesos;
    } else {
      servidor.procesosRestantes = "Estable";
    }

    if (ce > 400 && temp2 === temp && carga > 80) {
      servidoresEnRiesgo.push(servidor);
    } else if (ce > 400 || temp2 === temp || carga > 80) {
      servidoresEnRiesgo.push(servidor);
    }

    sumaCpu += carga;

    if (temp > temperaturaMaxima) {
      temperaturaMaxima = temp;
    }
  }

  const promedioCpu = sumaCpu / servidores.length;

  actualizarMetricas(
    servidores.length,
    conteoOk,
    conteoAdvertencia,
    conteoCritico,
    promedioCpu,
    temperaturaMaxima
  );

  renderizarTablaAnalizada();
  crearGraficoEstados(conteoOk, conteoAdvertencia, conteoCritico);
  crearGraficoTemperaturas();
  generarReporteFinal();
}

function renderizarTablaInicial() {
  const cuerpo = document.getElementById("tablaResultados");
  cuerpo.innerHTML = "";

  for (let i = 0; i < servidores.length; i++) {
    const s = servidores[i];

    cuerpo.innerHTML += `
      <tr>
        <td>${s.id}</td>
        <td>${s.carga}</td>
        <td>${s.consumoEnergia}</td>
        <td>${s.temperatura}</td>
        <td>-</td>
        <td>-</td>
        <td>-</td>
      </tr>
    `;
  }
}

function renderizarTablaAnalizada() {
  const cuerpo = document.getElementById("tablaResultados");
  cuerpo.innerHTML = "";

  for (let i = 0; i < servidores.length; i++) {
    const s = servidores[i];
    let claseEstado = "";

    if (s.estado === "OK") {
      claseEstado = "estado-ok";
    } else if (s.estado === "ADVERTENCIA") {
      claseEstado = "estado-advertencia";
    } else if (s.estado === "CRÍTICO") {
      claseEstado = "estado-critico";
    }

    cuerpo.innerHTML += `
      <tr>
        <td>${s.id}</td>
        <td>${s.carga}</td>
        <td>${s.consumoEnergia}</td>
        <td>${s.temperatura}</td>
        <td>${s.excesoEnergia > 0 ? s.excesoEnergia + " W" : "No"}</td>
        <td class="${claseEstado}">${s.estado}</td>
        <td>${s.procesosRestantes}</td>
      </tr>
    `;
  }
}

function actualizarMetricas(total, ok, advertencia, critico, promedioCpu, maxTemp) {
  document.getElementById("totalRegistros").textContent = total;
  document.getElementById("conteoOk").textContent = ok;
  document.getElementById("conteoAdvertencia").textContent = advertencia;
  document.getElementById("conteoCritico").textContent = critico;
  document.getElementById("promedioCpu").textContent = promedioCpu.toFixed(2) + "%";
  document.getElementById("maxTemp").textContent = maxTemp + "°C";
}

function limpiarMetricas() {
  document.getElementById("totalRegistros").textContent = "0";
  document.getElementById("conteoOk").textContent = "0";
  document.getElementById("conteoAdvertencia").textContent = "0";
  document.getElementById("conteoCritico").textContent = "0";
  document.getElementById("promedioCpu").textContent = "0%";
  document.getElementById("maxTemp").textContent = "0°C";
}

function crearGraficoEstados(ok, advertencia, critico) {
  const ctx = document.getElementById("graficoEstados");

  if (graficoEstados) {
    graficoEstados.destroy();
  }

  graficoEstados = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["OK", "Advertencia", "Crítico"],
      datasets: [{
        label: "Cantidad de servidores",
        data: [ok, advertencia, critico],
        backgroundColor: ["#16a34a", "#f59e0b", "#dc2626"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });
}

function crearGraficoTemperaturas() {
  const ctx = document.getElementById("graficoTemperaturas");

  if (graficoTemperaturas) {
    graficoTemperaturas.destroy();
  }

  graficoTemperaturas = new Chart(ctx, {
    type: "line",
    data: {
      labels: servidores.map(s => s.id),
      datasets: [{
        label: "Temperatura (°C)",
        data: servidores.map(s => s.temperatura),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.15)",
        fill: true,
        tension: 0.2
      }]
    },
    options: {
      responsive: true
    }
  });
}

function destruirGraficos() {
  if (graficoEstados) {
    graficoEstados.destroy();
    graficoEstados = null;
  }

  if (graficoTemperaturas) {
    graficoTemperaturas.destroy();
    graficoTemperaturas = null;
  }
}

function generarReporteFinal() {
  const reporte = document.getElementById("reporteFinal");

  if (servidoresEnRiesgo.length === 0) {
    reporte.innerHTML = `
      <p><strong>Resultado:</strong> Todos los servidores están estables.</p>
    `;
    return;
  }

  let html = `
    <p><strong>Resultado:</strong> Se detectaron servidores en riesgo.</p>
    <p><strong>Total en riesgo:</strong> ${servidoresEnRiesgo.length}</p>
    <p><strong>Detalle:</strong></p>
  `;

  for (let i = 0; i < servidoresEnRiesgo.length; i++) {
    const s = servidoresEnRiesgo[i];
    html += `
      <p>
        ${s.id} | CPU: ${s.carga}% | Energía: ${s.consumoEnergia} W |
        Temperatura: ${s.temperatura} °C | Estado: ${s.estado}
      </p>
    `;
  }

  reporte.innerHTML = html;
}

function limpiarReporte() {
  document.getElementById("reporteFinal").innerHTML =
    "<p>No hay análisis disponible todavía.</p>";
}