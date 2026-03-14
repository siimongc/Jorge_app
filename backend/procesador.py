import pandas as pd
from typing import Dict, Any, List
import json

def process_financial_data(df_raw: pd.DataFrame) -> Dict[str, Any]:
    """
    Procesa un DataFrame transverso (Filas=Variables, Columnas=Tiempos)
    y lo convierte en una estructura por meses para React.
    """
    
    # 1. Limpiar y Transponer
    # Asumimos que la primera columna tiene los nombres de las cuentas (Ingresos, Gastos, etc.)
    col_nombres = df_raw.columns[0]
    
    # Rellenar nombres vacíos y limpiar
    df_raw[col_nombres] = df_raw[col_nombres].fillna("Desconocido").astype(str).str.strip()
    
    # Transponer usando la primera columna como index
    df = df_raw.set_index(col_nombres).T
    
    # Ahora las columnas son 'Año', 'Mes', 'Ingresos Netos', 'Utilidad neta', etc.
    # Limpiemos los nombres de las columnas quitando espacios extras
    df.columns = [str(c).strip() for c in df.columns]
    
    # Extraer las columnas de tiempo (Ignoraremos filas que no tengan Año/Mes válido)
    df = df.dropna(subset=['Año', 'Mes'])
    df['Año'] = pd.to_numeric(df['Año'], errors='coerce')
    df['Mes'] = pd.to_numeric(df['Mes'], errors='coerce')
    df = df.dropna(subset=['Año', 'Mes'])
    
    # Eliminar columnas duplicadas conservando solo la primera aparición
    # Esto evita el error de "arg must be 1-d array" cuando pd.to_numeric intenta operar sobre un DataFrame
    df = df.loc[:, ~df.columns.duplicated()]
    
    # Convertir todas las columnas (excepto Año/Mes) a numéricas
    for col in df.columns:
        if col not in ['Año', 'Mes']:
            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
            
    # Función segura para obtener una columna específica
    def get_col(name_variations):
        for name in name_variations:
            if name in df.columns:
                resultado = df[name]
                # Si pd devuelve un DataFrame (columnas duplicadas que sobrevivieron), tomar solo la primera
                if isinstance(resultado, pd.DataFrame):
                    return resultado.iloc[:, 0].fillna(0)
                return resultado.fillna(0)
        
        # Búsqueda parcial menos estricta
        for name in name_variations:
            for col in df.columns:
                if name.lower() in str(col).lower():
                    resultado = df[col]
                    if isinstance(resultado, pd.DataFrame):
                        return resultado.iloc[:, 0].fillna(0)
                    return resultado.fillna(0)
                    
        return pd.Series(0, index=df.index)

    # Variables Clave según la estructura compartida
    ingresos_netos = get_col(['Ingresos Netos', 'Ingresos netos', 'Ventas netas'])
    utilidad_bruta = get_col(['Utilidad Bruta', 'Utilidad bruta', 'Margen Bruto'])
    utilidad_operativa = get_col(['Utilidad operativa', 'Utilidad Operativa'])
    utilidad_neta = get_col(['Utilidad neta', 'Utilidad Neta', 'Utilidad neta contable'])
    
    gastos_directos = get_col(['Total Gastos Directos', 'Gastos Directos'])
    gastos_indirectos = get_col(['Total Gastos indirectos', 'Total Gastos Indirectos'])
    
    ventas_prod = get_col(['Ventas de producto', 'Venta producto'])
    ventas_cred = get_col(['Ventas Crédito', 'Venta Crédito'])
    
    admon = get_col(['Gastos  Admón y Ventas', 'Gastos Admón', 'Gastos Administracion'])
    cedi = get_col(['CEDI'])
    tecnologia = get_col(['Tecnología', 'Tecnologia'])
    
    # 2. Cálculos Previos / KPIs Matemáticos
    # Prevenimos división por cero
    ingresos_safe = ingresos_netos.replace(0, 1)
    
    df['Margen_Bruto_Pct'] = (utilidad_bruta / ingresos_safe) * 100
    df['Margen_Operativo_Pct'] = (utilidad_operativa / ingresos_safe) * 100
    df['Margen_Neto_Pct'] = (utilidad_neta / ingresos_safe) * 100
    
    # 3. Estructuración
    años_disponibles = sorted([int(x) for x in df['Año'].unique()])
    
    nombres_mes = {
        1: 'Ene', 2: 'Feb', 3: 'Mar', 4: 'Abr', 5: 'May', 6: 'Jun',
        7: 'Jul', 8: 'Ago', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dic'
    }
    
    monthly_data = []
    
    # Ordenar por año y mes
    df = df.sort_values(by=['Año', 'Mes'])
    
    for _, row in df.iterrows():
        año = int(row['Año'])
        mes_num = int(row['Mes'])
        
        # Extraer variables con fallback a 0 si falló algo
        monthly_data.append({
            'id': f"{año}-{mes_num}",
            'Año': año,
            'Mes_Num': mes_num,
            'Mes': nombres_mes.get(mes_num, str(mes_num)),
            
            # Valores Financieros Absolutos
            'Ingresos_Netos': float(row.get('Ingresos Netos', 0)),
            'Utilidad_Neta': float(row.get('Utilidad neta', 0)),
            'Gastos_Directos': float(row.get('Total Gastos Directos', 0)),
            'Gastos_Indirectos': float(row.get('Total Gastos indirectos', 0)),
            
            # Comparativas de Venta
            'Ventas_Producto': float(row.get('Ventas de producto', 0)),
            'Ventas_Credito': float(row.get('Ventas Crédito', 0)),
            
            # Desglose de Operaciones
            'Gastos_Admon': float(admon.loc[_] if _ in admon.index else 0),
            'Gastos_CEDI': float(cedi.loc[_] if _ in cedi.index else 0),
            'Gastos_Tecnologia': float(tecnologia.loc[_] if _ in tecnologia.index else 0),
            
            # KPIs (%)
            'Margen_Bruto': round(float(row.get('Margen_Bruto_Pct', 0)), 2),
            'Margen_Operativo': round(float(row.get('Margen_Operativo_Pct', 0)), 2),
            'Margen_Neto': round(float(row.get('Margen_Neto_Pct', 0)), 2)
        })
        
    return {
        "metadata": {
            "años_disponibles": años_disponibles
        },
        "monthly_data": monthly_data,
        "raw_preview": [] # No mandamos raw preview del transpuesto para ahorrar memoria JS
    }
