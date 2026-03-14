import pandas as pd
import numpy as np

def generar_excel_prueba_transpuesto():
    print("Generando Excel Transpuesto...")
    
    # 1. Definir la lista de Cuentas (Filas)
    cuentas = [
        "Ingresos omnicanalidad", "Ventas de producto", "Ventas Crédito",
        "Venta Contado", "Comisiones de sellers", "Otros ingresos operacionales",
        "Ingresos Crédito", "Intereses", "Ing por gestion de riesgo/Exced.cobertura",
        "Retorno Fianza", "Retorno Seguro de Vida", "Comisiones de aliados",
        "Otros ingresos de crédito", "Ingresos Netos", "Costo de Venta Neto",
        "Costo de Venta", "Otros Ingresos-Gestión Compras", "Costo financiero",
        "Cartera Castigada", "Utilidad Bruta", "Total Gastos Directos",
        "Gastos  Admón y Ventas", "CEDI", "Otros gastos operacionales",
        "Tecnología", "Utilidad operativa", "Total Gastos indirectos",
        "Gastos preoperativos", "Gastos S.A", "Publicidad y mercadeo",
        "Talento Humano", "Sac", "Otros Egresos/otros ingresos",
        "U.A.I", "Impuestos", "Utilidad neta", "Arrendamiento variable",
        "Utilidad neta contable", "Depreciaciones y amortizaciones",
        "Gasto de personal", "Venta Sellers", "Originación Aliados"
    ]
    
    # 2. Definir los Periodos (Columnas)
    # Ejemplo: 24 meses (2024 y 2025 enteros) + 12 de 2026
    años = [2024]*12 + [2025]*12 + [2026]*12
    meses = list(range(1,13)) * 3
    num_periodos = len(años)
    
    # Construir el diccionario inicial
    data = {
        "Cuenta": ["Año", "Mes"] + cuentas
    }
    
    np.random.seed(42)
    
    # Generar columnas iterativamente
    for i in range(num_periodos):
        año_actual = años[i]
        mes_actual = meses[i]
        
        col_name = f"Periodo_{i}"
        col_data = [año_actual, mes_actual]
        
        # Generar valores aleatorios realistas para las variables financieras
        # Escala: millones
        ingresos_netos = np.random.normal(500000, 20000)
        ventas_prod = ingresos_netos * 0.7
        ventas_cred = ingresos_netos * 0.3
        
        utilidad_bruta = ingresos_netos * 0.65 # 65% Margen
        gastos_directos = np.random.normal(120000, 5000)
        gastos_indirectos = np.random.normal(80000, 3000)
        
        admon = gastos_directos * 0.4
        cedi = gastos_directos * 0.35
        tec = gastos_directos * 0.25
        
        utilidad_op = utilidad_bruta - gastos_directos - gastos_indirectos
        utilidad_neta = utilidad_op * 0.7 # Quitando impuestos ficticios
        
        # Mapear los valores generados a las cuentas correspondientes
        for cuenta in cuentas:
            val = 0
            if cuenta == "Ingresos Netos": val = ingresos_netos
            elif cuenta == "Utilidad Bruta": val = utilidad_bruta
            elif cuenta == "Utilidad operativa": val = utilidad_op
            elif cuenta == "Utilidad neta": val = utilidad_neta
            elif cuenta == "Total Gastos Directos": val = gastos_directos
            elif cuenta == "Total Gastos indirectos": val = gastos_indirectos
            elif cuenta == "Ventas de producto": val = ventas_prod
            elif cuenta == "Ventas Crédito": val = ventas_cred
            elif cuenta == "Gastos  Admón y Ventas": val = admon
            elif cuenta == "CEDI": val = cedi
            elif cuenta == "Tecnología": val = tec
            else:
                # Resto de variables en ceros o aleatorio pequeño para que no estorbe
                val = np.random.normal(5000, 1000)
                
            col_data.append(round(val, 2))
            
        data[col_name] = col_data
        
    df = pd.DataFrame(data)
    
    # Exportar sin incluir los headers falsos generados
    df.to_excel("datos_reales_prueba.xlsx", index=False, header=False)
    print("✅ Excel Transpuesto generado exitosamente.")

if __name__ == "__main__":
    generar_excel_prueba_transpuesto()
