/* Производители камня, частые в Канаде и США; можно вписать любой другой (общий список для приложения и наклеек) */
(function (root) {
  root.SLAB_MAKERS = ["Silestone", "Dekton", "Caesarstone", "Cambria", "HanStone", "MSI Q Premium", "Vicostone", "LG Viatera", "Samsung Radianz",
    "Corian Quartz", "Wilsonart Quartz", "Compac", "Technistone", "Quartzforms", "Neolith", "Lapitec", "Cosentino Sensa", "Daltile ONE Quartz",
    "Pental Quartz", "Q Quartz", "Натуральный камень"];
  root.fillMakerList = function (dl) {
    if (!dl || dl.children.length) return;
    root.SLAB_MAKERS.forEach(function (m) { var o = document.createElement("option"); o.value = m; dl.appendChild(o); });
  };
})(window);
