import React, { useState, useMemo } from 'react';
import { DownloadCloud, BarChart3, TrendingUp, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [data, setData] = useState<any>(null);
  
  // Filtros
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/upload`, {
        method: 'POST',
        body: formData,
      });
      
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Error procesando el archivo');
      }
      
      setData(result);
      // Seleccionar "Todos los años" por defecto al cargar datos
      setSelectedYear('all');
      setIsUploading(false);
    } catch (error: any) {
      console.error('Error uploading file:', error);
      setIsUploading(false);
      alert(error.message || 'Error de conexión con el servidor Python.');
    }
  };

  // Lógica de Filtrado Dinámico
  const filteredMonthlyData = useMemo(() => {
    if (!data?.monthly_data) return [];
    
    let filtered = data.monthly_data;
    
    if (selectedYear !== 'all') {
      filtered = filtered.filter((row: any) => row.Año === selectedYear);
    }
    
    if (selectedMonth !== 'all') {
      filtered = filtered.filter((row: any) => row.Mes_Num === selectedMonth);
    }
    
    return filtered;
  }, [data, selectedYear, selectedMonth]);

  // Lógica para el Gráfico Comparativo de "Todos los Años"
  const yearlyComparisonData = useMemo(() => {
    if (!data?.monthly_data || selectedYear !== 'all') return [];
    
    // Nombres de los meses ordenados
    const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    
    // Crear el arreglo de 12 meses, cada uno con un objeto que contendrá el valor para cada año
    const comparison = meses.map((mes, index) => {
      const mesData: any = { Mes: mes, Mes_Num: index + 1 };
      
      data.metadata?.años_disponibles.forEach((año: number) => {
        // Buscar el dato de ese mes y año en la base original
        const found = data.monthly_data.find((d: any) => d.Año === año && d.Mes_Num === index + 1);
        // Si existe, lo guardamos con el año como clave
        if (found) {
          mesData[año.toString()] = found.Ingresos_Netos || 0;
        } else {
          mesData[año.toString()] = null; // No hay datos para ese mes/año
        }
      });
      return mesData;
    });
    
    return comparison;
  }, [data, selectedYear]);

  // Lógica para el Gráfico Comparativo de Gastos de "Todos los Años"
  const yearlyExpensesComparisonData = useMemo(() => {
    if (!data?.monthly_data || selectedYear !== 'all') return [];
    
    // Nombres de los meses ordenados
    const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    
    // Crear el arreglo de 12 meses, cada uno con un objeto que contendrá el valor para cada año
    const comparison = meses.map((mes, index) => {
      const mesData: any = { Mes: mes, Mes_Num: index + 1 };
      
      data.metadata?.años_disponibles.forEach((año: number) => {
        // Buscar el dato de ese mes y año en la base original
        const found = data.monthly_data.find((d: any) => d.Año === año && d.Mes_Num === index + 1);
        // Si existe, separamos las variables para mantener las proporciones visuales
        if (found) {
          mesData[`${año}_Directos`] = found.Gastos_Directos || 0;
          mesData[`${año}_Indirectos`] = found.Gastos_Indirectos || 0;
        } else {
          mesData[`${año}_Directos`] = null;
          mesData[`${año}_Indirectos`] = null;
        }
      });
      return mesData;
    });
    
    return comparison;
  }, [data, selectedYear]);

  // Indicadores Actuales (Tomamos del mes seleccionado, o el promedio del año si no hay mes)
  const currentKPIs = useMemo(() => {
    if (!data || filteredMonthlyData.length === 0) return null;
    
    // Si hay un mes específico seleccionado, mostramos sus KPIs
    if (selectedMonth !== 'all' && filteredMonthlyData.length === 1) {
      return filteredMonthlyData[0];
    }
    
    // Si no (ej: vista de todo el año), calculamos promedios
    const len = filteredMonthlyData.length;
    const avg = (key: string) => filteredMonthlyData.reduce((acc: number, val: any) => acc + (val[key] || 0), 0) / len;
    
    return {
      Margen_Bruto: avg('Margen_Bruto'),
      Margen_Operativo: avg('Margen_Operativo'),
      Margen_Neto: avg('Margen_Neto'),
      Ingresos_Netos: filteredMonthlyData.reduce((acc: number, val: any) => acc + (val.Ingresos_Netos || 0), 0),
      Utilidad_Neta: filteredMonthlyData.reduce((acc: number, val: any) => acc + (val.Utilidad_Neta || 0), 0),
      Gastos_Total: filteredMonthlyData.reduce((acc: number, val: any) => acc + (val.Gastos_Directos || 0) + (val.Gastos_Indirectos || 0), 0)
    };
  }, [filteredMonthlyData, selectedMonth, data]);


  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value);
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex text-dark-text">
      {/* Sidebar for Desktop/Tablet */}
      <aside className="hidden md:flex w-16 lg:w-64 bg-dark-card border-r border-dark-border flex-col transition-all duration-300 z-20">
        <div className="p-4 lg:p-6 border-b border-dark-border flex items-center justify-center lg:justify-start space-x-3">
          <div className="w-8 h-8 shrink-0 rounded bg-primary flex items-center justify-center font-bold text-white shadow-lg shadow-primary/30">
            <BarChart3 size={20} />
          </div>
          <h1 className="text-xl font-bold tracking-tight hidden lg:block">FinDash</h1>
        </div>
        
        <nav className="flex-1 p-3 lg:p-4 space-y-2 lg:space-y-1">
          <a href="#" className="flex items-center justify-center lg:justify-start space-x-3 p-3 lg:px-3 lg:py-2 bg-primary/10 text-primary rounded-xl lg:rounded-lg font-medium">
            <TrendingUp size={20} />
            <span className="hidden lg:block">Dashboard PyG</span>
          </a>
          {/* ... otros links ... */}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-dark-bg relative">
        {/* Header */}
        <header className="min-h-16 py-3 sm:py-0 border-b border-dark-border bg-dark-bg/80 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between px-4 lg:px-8 z-10 sticky top-0 gap-3 sm:gap-0 shrink-0">
          <div className="flex items-center w-full sm:w-auto justify-between sm:justify-start">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BarChart3 className="text-primary md:hidden" size={24} />
              <span className="hidden sm:inline">Dashboard Financiero e Indicadores</span>
              <span className="sm:hidden font-bold">FinDash</span>
            </h2>
          </div>
          
          {data && (
            <div className="flex items-center justify-center space-x-2 bg-dark-card py-1.5 px-3 rounded-lg border border-dark-border w-full sm:w-auto text-xs sm:text-sm overflow-x-auto no-scrollbar shrink-0">
              <Calendar size={16} className="text-primary shrink-0" />
              
              <select 
                className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              >
                <option value="all" className="bg-dark-card">Todos los Años</option>
                {data.metadata?.años_disponibles.map((año: number) => (
                  <option key={año} value={año} className="bg-dark-card">{año}</option>
                ))}
              </select>

              <span className="text-dark-muted">/</span>

              <select 
                className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              >
                <option value="all" className="bg-dark-card">Año Completo</option>
                {[
                  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
                ].map((mes, idx) => (
                  <option key={idx+1} value={idx+1} className="bg-dark-card">{mes}</option>
                ))}
              </select>
            </div>
          )}
        </header>

        {/* Workspace Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8 pb-24 sm:pb-8">
          
          {/* File Upload Section */}
          {!data ? (
            <div className="max-w-3xl mx-auto mt-10">
              <div className="mb-8 text-center animate-fade-in-up">
                <h3 className="text-3xl font-bold mb-3 tracking-tight">Datos Financieros</h3>
                <p className="text-dark-muted text-lg">Sube tu Excel mensual con las partidas del PyG y Balance para visualizar el ROI interactivo.</p>
              </div>

              <div 
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-14 text-center transition-all duration-300 ease-out shadow-xl mx-4 sm:mx-0 ${file ? 'border-primary bg-primary/5 shadow-primary/10' : 'border-dark-border hover:border-dark-muted bg-dark-card'}`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                <div className="w-20 h-20 bg-dark-bg rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-dark-border">
                  <DownloadCloud className="text-primary" size={32} />
                </div>
                
                {file ? (
                   <div>
                   <p className="text-xl font-semibold text-success mb-1">{file.name}</p>
                   <p className="text-md text-dark-muted mb-8">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                   
                   <button 
                     className="btn-primary w-full max-w-xs flex items-center justify-center space-x-2 mx-auto text-lg py-3"
                     onClick={handleUpload}
                     disabled={isUploading}
                   >
                     {isUploading ? (
                       <>
                         <div className="animate-spin h-5 w-5 border-2 border-white/20 border-t-white rounded-full"></div>
                         <span>Procesando...</span>
                       </>
                     ) : (
                       <span>Generar Visualizaciones</span>
                     )}
                   </button>
                    <button 
                      className="mt-6 text-sm text-dark-muted hover:text-white transition-colors"
                      onClick={() => setFile(null)}
                    >
                      Seleccionar otro archivo
                    </button>
                 </div>
                ) : (
                  <div>
                    <h4 className="text-xl font-medium mb-2">Arrastra tu archivo .xlsx aquí</h4>
                    <p className="text-dark-muted mb-8">Debe contener columnas como Ingresos, Activos Totales, Patrimonio, y Fecha.</p>
                    
                    <label className="btn-primary cursor-pointer inline-block shadow-lg px-6 py-3">
                      <span>Explorar Archivos</span>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept=".xlsx, .xls" 
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          ) : (
            
            /* Dashboard Layout (Split Grid) */
            <div className="flex flex-col xl:flex-row gap-6 h-full">
              
              {/* Columna Izquierda: Gráficos (Flex-grow) */}
              <div className="flex-1 flex flex-col gap-6 min-w-0">
                
                {/* Gran Chart: Ingresos Netos */}
                <div className="card flex flex-col h-[300px] sm:h-[400px] shrink-0">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold">Evolución de Utilidad y Ventas</h3>
                      <p className="text-sm text-dark-muted">Comparativa Ingresos Netos vs Utilidad Neta</p>
                    </div>
                    {currentKPIs && (
                      <div className="text-right">
                        <div className="text-sm text-dark-muted">Ventas del Periodo</div>
                        <div className="text-xl font-bold text-success">{formatCurrency(currentKPIs.Ingresos_Netos)}</div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      {selectedYear === 'all' ? (
                        /* Gráfica Multilínea (Comparativa Anual) */
                        <LineChart data={yearlyComparisonData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dark-border)" vertical={false} />
                          <XAxis dataKey="Mes" stroke="var(--color-dark-muted)" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis 
                            stroke="var(--color-dark-muted)" 
                            fontSize={12}
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(value) => `$${value/1000}k`}
                          />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: 'var(--color-dark-card)', borderColor: 'var(--color-dark-border)', borderRadius: '0.5rem' }}
                            formatter={(value: any, name: any) => [formatCurrency(Number(value) || 0), `Ingresos ${name}`]}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
                          
                          {/* Generar una línea por cada año disponible con colores dinámicos */}
                          {data?.metadata?.años_disponibles.map((año: number, index: number) => {
                            const colors = ['var(--color-success)', 'var(--color-primary)', 'var(--color-warning)', 'var(--color-danger)', 'var(--color-indigo-400)'];
                            return (
                              <Line 
                                key={año}
                                type="monotone" 
                                dataKey={año.toString()} 
                                name={año.toString()} 
                                stroke={colors[index % colors.length]} 
                                strokeWidth={3} 
                                dot={{r: 4}} 
                                activeDot={{r: 6}} 
                                connectNulls
                              />
                            )
                          })}
                        </LineChart>
                      ) : (
                        /* Gráfica de Área (Año Específico Individual) */
                        <AreaChart data={filteredMonthlyData}>
                          <defs>
                            <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dark-border)" vertical={false} />
                          <XAxis 
                            dataKey="Mes" 
                            stroke="var(--color-dark-muted)" fontSize={12} tickLine={false} axisLine={false} 
                          />
                          <YAxis 
                            stroke="var(--color-dark-muted)" 
                            fontSize={12}
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(value) => `$${value/1000}k`}
                          />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: 'var(--color-dark-card)', borderColor: 'var(--color-dark-border)', borderRadius: '0.5rem' }}
                            formatter={(value: any, name: any) => [formatCurrency(Number(value) || 0), name === 'Ingresos_Netos' ? 'Ingresos Netos' : 'Utilidad Neta']}
                          />
                          <Area type="monotone" dataKey="Ingresos_Netos" name="Ingresos_Netos" stroke="var(--color-success)" strokeWidth={3} fillOpacity={1} fill="url(#colorIngresos)" />
                          <Area type="monotone" dataKey="Utilidad_Neta" name="Utilidad_Neta" stroke="var(--color-primary)" strokeWidth={2} fillOpacity={0.5} fill="var(--color-primary)" />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Second Chart: Gastos Operacionales vs Indirectos */}
                <div className="card flex flex-col h-[300px] sm:h-[350px] shrink-0">
                  <div className="mb-4">
                    <h3 className="text-lg font-bold">Distribución de Gastos</h3>
                    <p className="text-sm text-dark-muted">Comparativa Mensual: Operacionales vs Indirectos</p>
                  </div>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      {selectedYear === 'all' ? (
                        /* Gráfica Multilínea Anual de Gastos Totales */
                        <LineChart data={yearlyExpensesComparisonData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dark-border)" vertical={false} />
                          <XAxis dataKey="Mes" stroke="var(--color-dark-muted)" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis 
                            stroke="var(--color-dark-muted)" 
                            fontSize={12}
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(value) => `$${value/1000}k`}
                          />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: 'var(--color-dark-card)', borderColor: 'var(--color-dark-border)', borderRadius: '0.5rem' }}
                            formatter={(value: any, name: any) => [
                              formatCurrency(Number(value) || 0), 
                              name.toString().replace('_', ' ')
                            ]}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
                          
                          {/* Generar dos líneas por cada año disponible (Directos Warning, Indirectos Danger) */}
                          {data?.metadata?.años_disponibles.map((año: number, index: number) => {
                            // Para distinguir los años mientras mentenemos el mismo color,
                            // podemos hacer las líneas más gruesas/fuertes para los años más recientes.
                            const maxAños = data.metadata.años_disponibles.length;
                            const opacityFactor = 0.4 + (0.6 * ((index + 1) / maxAños)); // De 0.4 a 1.0 según qué tan reciente
                            const strokeWidthDirect = 2 + (1.5 * (index / maxAños));
                            const strokeWidthIndirect = 1.5 + (1 * (index / maxAños));

                            return (
                              <React.Fragment key={año}>
                                <Line 
                                  type="monotone" 
                                  dataKey={`${año}_Directos`} 
                                  name={`${año} Directos`} 
                                  stroke="var(--color-warning)" 
                                  strokeWidth={strokeWidthDirect} 
                                  strokeOpacity={opacityFactor}
                                  dot={{ r: 3, fill: "var(--color-warning)", fillOpacity: opacityFactor }} 
                                  activeDot={{r: 6}} 
                                  connectNulls
                                />
                                <Line 
                                  type="monotone" 
                                  dataKey={`${año}_Indirectos`} 
                                  name={`${año} Indirectos`} 
                                  stroke="var(--color-danger)" 
                                  strokeWidth={strokeWidthIndirect} 
                                  strokeOpacity={opacityFactor}
                                  strokeDasharray="4 4"
                                  dot={{ r: 2, fill: "var(--color-danger)", fillOpacity: opacityFactor }} 
                                  activeDot={{r: 5}} 
                                  connectNulls
                                />
                              </React.Fragment>
                            )
                          })}
                        </LineChart>
                      ) : (
                        /* Gráfica Comparativa Directos vs Indirectos (Año Específico Individual) */
                        <LineChart data={filteredMonthlyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-dark-border)" vertical={false} />
                          <XAxis 
                            dataKey="Mes" 
                            stroke="var(--color-dark-muted)" fontSize={12} tickLine={false} axisLine={false} 
                          />
                          <YAxis 
                            stroke="var(--color-dark-muted)" 
                            fontSize={12}
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(value) => `$${value/1000}k`}
                          />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: 'var(--color-dark-card)', borderColor: 'var(--color-dark-border)', borderRadius: '0.5rem' }}
                            formatter={(value: any, name: any) => [formatCurrency(Number(value) || 0), name === 'Gastos_Directos' ? 'Directos' : 'Indirectos']}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
                          <Line type="monotone" dataKey="Gastos_Directos" name="Gastos_Directos" stroke="var(--color-warning)" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                          <Line type="monotone" dataKey="Gastos_Indirectos" name="Gastos_Indirectos" stroke="var(--color-danger)" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                        </LineChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
              
              {/* Columna Derecha: Tarjetas de KPI (Width fijo) */}
              <div className="w-full xl:w-80 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-dark-border">
                  <h3 className="text-lg font-bold">Indicadores Clave</h3>
                  <span className="text-xs font-medium px-2 py-1 bg-primary/20 text-primary rounded-full">
                    {selectedMonth === 'all' 
                      ? (selectedYear === 'all' ? 'Histórico General' : `Acumulado ${selectedYear}`) 
                      : `${filteredMonthlyData[0]?.Mes || ''} ${selectedYear === 'all' ? '' : selectedYear}`
                    }
                  </span>
                </div>
                
                {currentKPIs && (
                  <div className="grid grid-cols-2 xl:grid-cols-1 gap-4 overflow-y-auto pr-2 pb-4">
                    
                    {/* Tarjetas KPI */}
                    {[
                      { id: 'MG_BRUTO', title: 'Margen Bruto', val: currentKPIs.Margen_Bruto, suf: '%', desc: 'Utilidad Bruta / Ventas Netas', color: 'text-success' },
                      { id: 'MG_OPER', title: 'Margen Operativo', val: currentKPIs.Margen_Operativo, suf: '%', desc: 'Utilidad Op. / Ventas Netas', color: 'text-primary' },
                      { id: 'MG_NETO', title: 'Margen Neto', val: currentKPIs.Margen_Neto, suf: '%', desc: 'Utilidad Final Post-Imp.', color: 'text-indigo-400' },
                      { id: 'SALES_PROD', title: 'Ventas Producto', val: (currentKPIs.Ingresos_Netos ? (filteredMonthlyData.reduce((a:any,v:any)=>a+v.Ventas_Producto,0)/currentKPIs.Ingresos_Netos*100) : 0), suf: '%', desc: 'Composición de la venta', color: 'text-emerald-400' },
                      { id: 'SALES_CRED', title: 'Ventas Crédito', val: (currentKPIs.Ingresos_Netos ? (filteredMonthlyData.reduce((a:any,v:any)=>a+v.Ventas_Credito,0)/currentKPIs.Ingresos_Netos*100) : 0), suf: '%', desc: 'Composición de la venta', color: 'text-amber-500' },
                      { id: 'EXP_COMP', title: 'Carga Operativa', val: (currentKPIs.Ingresos_Netos ? (currentKPIs.Gastos_Total/currentKPIs.Ingresos_Netos*100) : 0), suf: '%', desc: 'Proporción Gastos a Ventas', color: 'text-danger' },
                    ].map((kpi) => (
                      <div key={kpi.id} className="card p-4 hover:border-dark-muted transition-colors group">
                        <p className="text-xs text-dark-muted font-medium mb-1 uppercase tracking-wider">{kpi.title}</p>
                        <div className="flex items-baseline space-x-1">
                          <h4 className={`text-3xl font-bold tracking-tight ${kpi.color}`}>
                            {kpi.val ? kpi.val.toFixed(2) : '0.00'}
                          </h4>
                          <span className={`text-sm font-semibold ${kpi.color} opacity-80`}>{kpi.suf}</span>
                        </div>
                        <p className="text-xs text-dark-muted mt-2 opacity-0 group-hover:opacity-100 transition-opacity">{kpi.desc}</p>
                      </div>
                    ))}
                    
                  </div>
                )}
                
                {/* Botón de Reset y Debug */}
                <div className="mt-auto pt-4">
                  <button 
                    className="w-full py-3 border border-dark-border rounded-xl text-sm font-medium hover:bg-dark-border/50 hover:text-white transition-all text-dark-muted"
                    onClick={() => setData(null)}
                  >
                    Cargar nueva base de datos
                  </button>
                  {data?.metadata && (
                    <p className="text-[10px] text-center text-dark-muted/50 mt-3">
                      Procesado vía Pandas API ({data.processing_time_ms?.toFixed(0)}ms)
                    </p>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden absolute bottom-0 left-0 w-full bg-dark-card/95 backdrop-blur-lg border-t border-dark-border flex items-center justify-around p-3 z-50 pb-safe">
          <a href="#" className="flex flex-col items-center justify-center text-primary">
            <TrendingUp size={20} />
            <span className="text-[10px] mt-1 font-medium">Dashboard</span>
          </a>
          <a href="#" className="flex flex-col items-center justify-center text-dark-muted hover:text-white transition-colors">
            <Calendar size={20} />
            <span className="text-[10px] mt-1 font-medium">Periodos</span>
          </a>
          <button onClick={() => setData(null)} className="flex flex-col items-center justify-center text-dark-muted hover:text-danger transition-colors">
            <DownloadCloud size={20} />
            <span className="text-[10px] mt-1 font-medium">Subir Base</span>
          </button>
        </nav>
      </main>
    </div>
  );
}

export default App;
