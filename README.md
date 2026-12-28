# Guía Técnica: App Misionera Offline en Visual Basic con Gemini Code Assist

> **Proyecto:** Salida Misionera Verano 2027 — Comunidad Sagrado Corazón de Jesús (Algarrobo Norte)  
> **Fechas de misión:** Martes 26 al sábado 30 de enero de 2027  
> **Hito previo:** Lunes 18 de enero de 2027  
> **Objetivo:** Crear una aplicación **100% offline** para consultar toda la estructura de la *Guía Maestra Editable* (Módulos 1 al 6, guiones de visita, oraciones, bendiciones, liturgia, FAQ y registro de contactos) usando **Visual Basic (VB.NET)** y **Gemini Code Assist**.

---

## 0. Nota Técnica Importante (Escritorio vs. Móvil)

**Visual Basic .NET (VB.NET)** es un lenguaje ideal para crear aplicaciones **Windows (WinForms / WPF)** de forma rápida en Visual Studio. Sin embargo, para **ejecutar directamente en teléfonos Android o iOS**, .NET MAUI y las plataformas móviles modernas utilizan **C#** o tecnologías web (**PWA**).

Con este proyecto tienes **dos rutas** usando Gemini Code:
1. **Ruta A (VB.NET puro — WinForms):** Crear la aplicación de escritorio en **Visual Basic** para la sede base (laptop/tablet con Windows en Algarrobo Norte) donde se centralizan todas las lecturas, impresión rápida y consolidación de fichas de contacto.
2. **Ruta B (Móvil real — Exportación desde la app VB o migración guiada):
