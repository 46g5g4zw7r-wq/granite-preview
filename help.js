/* Подсказки «Как это работает» для каждой вкладки и страницы (4 языка) */
(function (root) {
  "use strict";
  var TITLE = { ru: "Как это работает", fr: "Comment ça marche", en: "How it works", es: "Cómo funciona" };
  var H = {
    stock: {
      ru: ["Здесь все свободные слэбы и остатки склада. Ничего не удаляется: проданное, отданное в работу и брак просто уходят из этого списка, а записи остаются в журнале.",
           "«+ Добавить» — завести кусок вручную. Быстрее — отсканировать QR-наклейку: код, название, размер и ячейка заполнятся сами.",
           "Фильтры: «Целые плиты / Остатки» и «Свободные / В резерве / Проданные». Повторный клик по фильтру продажи снимает его.",
           "На карточке: «К работе» — отдать кусок в работу по номеру, «Брак» — с причиной, «Резерв» — держать для клиента или работы до даты, «Продано» — кусок уходит из остатков.",
           "Поиск находит по названию, ячейке, коду, производителю и номеру работы."],
      fr: ["Toutes les plaques et chutes libres. Rien n’est supprimé : vendu, au travail ou rebut quittent cette liste, l’historique reste.",
           "« + Ajouter » pour une saisie manuelle. Plus rapide : scanner l’étiquette QR, tout se remplit seul.",
           "Filtres : « Plaques / Chutes » et « Libres / Réservées / Vendues ». Un deuxième clic retire le filtre de vente.",
           "Sur la carte : « Au travail », « Rebut », « Réserver » (client ou travail, jusqu’à une date), « Vendu ».",
           "La recherche trouve par nom, emplacement, code, fabricant et numéro de travail."],
      en: ["All free slabs and remnants. Nothing is deleted: sold, sent to a job or rejected pieces leave this list, the history stays in the log.",
           "“+ Add” to enter a piece by hand. Faster: scan the QR label — code, name, size and cell fill in by themselves.",
           "Filters: “Whole slabs / Remnants” and “Free / Reserved / Sold”. Click a sale filter again to clear it.",
           "On a card: “To job” (by job number), “Reject” (with a reason), “Reserve” (for a client or job until a date), “Sold” (leaves the stock).",
           "Search finds by name, cell, code, manufacturer and job number."],
      es: ["Todas las placas y restos libres. No se borra nada: lo vendido, en trabajo o desechado sale de esta lista y el historial queda.",
           "« + Añadir » para entrada manual. Más rápido: escanear la etiqueta QR y todo se rellena solo.",
           "Filtros: «Placas / Restos» y «Libres / Reservadas / Vendidas». Un segundo clic quita el filtro de venta.",
           "En la tarjeta: «A trabajo», «Desecho», «Reservar» (cliente o trabajo hasta una fecha), «Vendido».",
           "La búsqueda encuentra por nombre, celda, código, fabricante y número de trabajo."]
    },
    shop: {
      ru: ["«📷 Сканировать QR» — наведите камеру на наклейку куска: новый кусок заведётся, известный — откроет выбор «К работе / Брак».",
           "«+ Добавить кусок» — завести кусок с фото. «📐 Сфотографировать и измерить» — размер остатка по фото с маркером.",
           "«✅ Отметка работы» — начать и закончить этап по номеру работы (распил, полировка…). По этим отметкам админ видит время и исполнителей.",
           "Кусок в резерве под другую работу цех взять не может — сайт подскажет обратиться в офис.",
           "Сверху — ваши счётчики и список ваших работ. Кнопки «Сканировать QR» и «Добавить кусок» видны, только если админ поставил вам галочку «Добавляет куски»."],
      fr: ["« 📷 Scanner le QR » : nouvelle pièce créée, pièce connue → « Au travail / Rebut ».",
           "« + Ajouter une pièce » avec photo. « 📐 Photographier et mesurer » : taille d’une chute par photo avec le marqueur.",
           "« ✅ Pointage du travail » : commencer / terminer une étape par numéro de travail. L’administrateur voit le temps et qui l’a fait.",
           "Une pièce réservée pour un autre travail ne peut pas être prise : demandez au bureau.",
           "En haut : vos compteurs et vos travaux. « Scanner » et « Ajouter une pièce » n’apparaissent que si l’administrateur a coché « Ajoute des pièces »."],
      en: ["“📷 Scan QR”: a new piece is created, a known one opens “To job / Reject”.",
           "“+ Add piece” with a photo. “📐 Photograph and measure”: remnant size from a photo with the marker.",
           "“✅ Work check-in”: start and finish a stage by job number (cutting, polishing…). The admin sees the time and who did it.",
           "A piece reserved for another job cannot be taken — the app tells you to ask the office.",
           "At the top: your counters and your jobs. “Scan QR” and “Add piece” show only if the admin ticked “Can add pieces” for you."],
      es: ["« 📷 Escanear QR »: pieza nueva se crea, una conocida abre «A trabajo / Desecho».",
           "« + Añadir pieza » con foto. « 📐 Fotografiar y medir »: medida de un resto con el marcador.",
           "« ✅ Registro de trabajo »: empezar y terminar una etapa por número de trabajo. El administrador ve el tiempo y quién lo hizo.",
           "Una pieza reservada para otro trabajo no se puede tomar: consulte a la oficina.",
           "Arriba: sus contadores y sus trabajos. «Escanear QR» y «Añadir pieza» solo aparecen si el administrador marcó «Añade piezas»."]
    },
    shopwork: {
      ru: ["Сверху — сколько у вас работ сейчас в работе, сколько закончено сегодня и всего. Ниже — список ваших работ.",
           "«✅ Отметка работы» — введите или отсканируйте номер работы, нажмите «Начать», а когда закончили — «Закончить». Ваша работа уже указана админом.",
           "«📐 Сфотографировать и измерить» — размер остатка по фото с маркером."],
      fr: ["En haut : vos travaux en cours, terminés aujourd’hui et au total. En dessous, la liste de vos travaux.",
           "« ✅ Pointage du travail » : saisissez ou scannez le numéro, « Commencer », puis « Terminer ». Votre poste est déjà indiqué par l’administrateur.",
           "« 📐 Photographier et mesurer » : taille d’une chute par photo avec le marqueur."],
      en: ["At the top: your jobs in progress, finished today and in total. Below: the list of your jobs.",
           "“✅ Work check-in”: type or scan the job number, press Start, then Finish when done. Your job is already set by the admin.",
           "“📐 Photograph and measure”: remnant size from a photo with the marker."],
      es: ["Arriba: sus trabajos en curso, terminados hoy y en total. Debajo, la lista de sus trabajos.",
           "«✅ Registro de trabajo»: escriba o escanee el número, pulse Empezar y luego Terminar. Su puesto ya lo indicó el administrador.",
           "«📐 Fotografiar y medir»: medida de un resto con el marcador."]
    },
    intake: {
      ru: ["Все поступившие куски, новые сверху: когда, производитель, название, размер и кто принял.",
           "Строка появляется сама, когда кусок заводят через «+ Добавить» или скан наклейки.",
           "Производитель (Silestone, Caesarstone, HanStone…) выбирается из подсказки или вписывается свой — так одинаковые названия разных компаний не путаются."],
      fr: ["Toutes les pièces reçues, les plus récentes en haut : date, fabricant, nom, dimensions, qui a reçu.",
           "La ligne apparaît dès qu’une pièce est ajoutée (« + Ajouter » ou scan).",
           "Le fabricant (Silestone, Caesarstone, HanStone…) se choisit dans la liste ou se saisit librement."],
      en: ["Every piece received, newest first: when, manufacturer, name, size and who received it.",
           "A row appears by itself when a piece is added via “+ Add” or a label scan.",
           "Pick the manufacturer (Silestone, Caesarstone, HanStone…) from the list or type your own, so same-named products from different companies don’t get mixed up."],
      es: ["Todas las piezas recibidas, las nuevas arriba: cuándo, fabricante, nombre, medidas y quién la recibió.",
           "La fila aparece sola al añadir una pieza («+ Añadir» o escaneo).",
           "El fabricante (Silestone, Caesarstone, HanStone…) se elige de la lista o se escribe."]
    },
    journal: {
      ru: ["История всех действий: в работу, брак, резерв, продажа, в мусор, а также отметки цеха «▶ начал / ■ закончил» по этапам.",
           "Записи не удаляются и видны всем разделам."],
      fr: ["Historique de toutes les actions : travail, rebut, réserve, vente, jeté, et pointages ▶ / ■ de l’atelier.", "Les entrées ne sont jamais supprimées."],
      en: ["History of every action: to job, reject, reserve, sold, discarded, plus shop-floor ▶ start / ■ finish check-ins.", "Entries are never deleted."],
      es: ["Historial de todas las acciones: trabajo, desecho, reserva, venta, desechado y registros ▶ / ■ del taller.", "Los registros nunca se borran."]
    },
    orders: {
      ru: ["Введите номер работы и клиента и нажмите «Добавить» — работа откроется и появится в списке.",
           "Офис: во вкладке «Остатки» нажмите «К работе» на куске — номер и клиент подставятся сами. Цех: сканируйте куски, пока работа открыта.",
           "Если кусок не подошёл, добавьте к той же работе ещё один. «Закрыть работу» — когда всё набрано."],
      fr: ["Saisissez le numéro et le client puis « Ajouter » : le travail est ouvert et listé.",
           "Bureau : dans « Stock », « Au travail » sur la pièce — numéro et client remplis. Atelier : scannez les pièces tant que le travail est ouvert.",
           "Si une pièce ne convient pas, ajoutez-en une autre au même travail. « Fermer le travail » à la fin."],
      en: ["Type the job number and client and press “Add” — the job opens and shows in the list.",
           "Office: in “Stock”, press “To job” on a piece — number and client are filled in. Shop floor: scan pieces while the job is open.",
           "If a piece doesn’t fit, add another to the same job. “Close job” when you are done."],
      es: ["Escriba el número de trabajo y el cliente y pulse «Añadir»: el trabajo se abre y aparece en la lista.",
           "Oficina: en «Existencias», «A trabajo» en la pieza — número y cliente se rellenan. Taller: escanee piezas con el trabajo abierto.",
           "Si una pieza no sirve, añada otra al mismo trabajo. «Cerrar trabajo» al terminar."]
    },
    staff: {
      ru: ["Добавьте сотрудника: имя, логин (подставляется из имени), раздел (Цех или Офис) и временный пароль. Передайте ему логин и временный пароль — при первом входе он придумает свой.",
           "«Сбросить пароль» — выдать новый временный пароль, если сотрудник забыл свой. «Удалить» — сотрудник больше не сможет войти; его записи в журнале останутся.",
           "Каждый видит только свой раздел; админ может открыть любой раздел кнопками вверху."],
      fr: ["Ajoutez un employé : nom, identifiant (proposé d’après le nom), section et mot de passe temporaire. À la première connexion il choisit le sien.",
           "« Réinitialiser » donne un nouveau mot de passe temporaire. « Supprimer » bloque l’accès ; l’historique reste.",
           "Chacun ne voit que sa section ; l’administrateur peut ouvrir toutes les sections."],
      en: ["Add an employee: name, login (suggested from the name), section (Shop floor or Office) and a temporary password. They choose their own on first sign-in.",
           "“Reset password” issues a new temporary password. “Delete” blocks sign-in; their log entries stay.",
           "Everyone sees only their section; the admin can open any section from the header."],
      es: ["Añada un empleado: nombre, usuario (propuesto desde el nombre), sección y contraseña temporal. En el primer acceso elige la suya.",
           "«Restablecer» da una nueva contraseña temporal. «Eliminar» bloquea el acceso; su historial queda.",
           "Cada uno ve solo su sección; el administrador puede abrir todas."]
    },
    catalog: {
      ru: ["Справочник позиций: название, тип, размер, ячейка. Администратор может добавлять и удалять строки."],
      fr: ["Répertoire des articles : nom, type, taille, emplacement. L’administrateur peut ajouter et supprimer des lignes."],
      en: ["Reference list of items: name, type, size, cell. The admin can add and remove rows."],
      es: ["Lista de referencia: nombre, tipo, medida, celda. El administrador puede añadir y quitar filas."]
    },
    status: {
      ru: ["Цех отмечает работу на странице «Отметка работы»: этап, номер работы, «Начать» и «Закончить».",
           "«Сейчас в работе» — кто какой этап делает прямо сейчас и сколько уже идёт. Обновляется само каждые 30 секунд.",
           "«Работы» — по каждой работе текущий этап, сколько этапов пройдено и общее время работы. Нажмите на работу — увидите все этапы: кто делал, когда начал и закончил, сколько заняло.",
           "«Готово» ставится, когда закончен «Финальный контроль». Поиск — по номеру работы, период — сегодня, 7 дней или всё."],
      fr: ["L’atelier pointe sur « Pointage du travail » : étape, numéro, « Commencer » / « Terminer ».",
           "« En cours » : qui fait quelle étape maintenant et depuis combien de temps (mise à jour toutes les 30 s).",
           "« Travaux » : étape actuelle, nombre d’étapes et temps total. Cliquez pour voir chaque étape : qui, début, fin, durée.",
           "« Terminé » après le « Contrôle final ». Recherche par numéro ; période : aujourd’hui, 7 jours, tout."],
      en: ["The shop floor checks in on “Work check-in”: stage, job number, Start and Finish.",
           "“In progress now”: who is on which stage right now and for how long. Refreshes every 30 seconds.",
           "“Jobs”: current stage, stages done and total work time. Click a job to see every stage — who, start, finish, time.",
           "“Done” appears after “Final inspection” is finished. Search by job number; period: today, 7 days or all."],
      es: ["El taller registra en «Registro de trabajo»: etapa, número, «Empezar» y «Terminar».",
           "«En curso ahora»: quién hace qué etapa y desde cuándo. Se actualiza cada 30 segundos.",
           "«Trabajos»: etapa actual, etapas hechas y tiempo total. Pulse un trabajo para ver cada etapa: quién, inicio, fin, tiempo.",
           "«Listo» tras el «Control final». Búsqueda por número; período: hoy, 7 días o todo."]
    },
    labels: {
      ru: ["Впишите название камня, при желании размер, ячейку и номер работы, количество наклеек — «Сформировать», затем «Печатать».",
           "Номера S-… берутся из общего счётчика, повторов не будет. Печатайте в масштабе 100 %.",
           "Наклейку клеят на слэб; при скане в приложении всё заполнится само."],
      fr: ["Nom de la pierre, et si besoin dimensions, emplacement, numéro de travail, nombre d’étiquettes — « Générer », puis « Imprimer ».",
           "Les numéros S-… viennent du compteur commun, sans doublons. Imprimez à 100 %.", "Au scan, tout se remplit dans l’application."],
      en: ["Enter the stone name and, if needed, size, cell, job number and how many labels — “Generate”, then “Print”.",
           "S-… numbers come from the shared counter, so there are no duplicates. Print at 100 % scale.", "Stick the label on the slab; scanning it fills everything in the app."],
      es: ["Nombre de la piedra y, si quiere, medidas, celda, número de trabajo y cuántas etiquetas — «Generar» y luego «Imprimir».",
           "Los números S-… salen del contador común, sin repetidos. Imprima al 100 %.", "Al escanear, todo se rellena en la aplicación."]
    }
  };
  function lang() { try { return localStorage.getItem("granite.lang") || "en"; } catch (e) { return "en"; } }
  // <details> с подсказкой; open — раскрыта (первый раз на этой вкладке)
  function box(key, lg, id) {
    lg = lg || lang();
    var d = document.createElement("details"); d.className = "help"; if (id) d.id = id;
    var seen = false; try { seen = !!localStorage.getItem("granite.helpSeen." + key); } catch (e) {}
    if (!seen) d.open = true;
    d.addEventListener("toggle", function () { if (!d.open) try { localStorage.setItem("granite.helpSeen." + key, "1"); } catch (e) {} });
    var s = document.createElement("summary"); s.textContent = "ⓘ " + (TITLE[lg] || TITLE.ru); d.appendChild(s);
    var ul = document.createElement("ul");
    ((H[key] || {})[lg] || (H[key] || {}).ru || []).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    d.appendChild(ul);
    return d;
  }
  root.SlabHelp = { box: box, texts: H };
})(window);
