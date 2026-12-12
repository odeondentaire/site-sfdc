// SFDC – scripts du site (menu mobile, envoi des formulaires)
(function () {
  "use strict";

  // Menu mobile
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav-principale");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  // Formulaire de contact : champs d'adhésion affichés si « Demande d'adhésion »,
  // présélection via /contact/?sujet=adhesion
  var profil = document.getElementById("c-profil");
  var adhesionFields = document.getElementById("adhesion-fields");
  var ADHESION = "Demande d'adhésion";
  if (profil && adhesionFields) {
    var syncAdhesion = function () {
      var on = profil.value === ADHESION;
      adhesionFields.hidden = !on;
      adhesionFields.disabled = !on;
      var objet = document.getElementById("c-objet");
      if (on && objet && !objet.value) objet.value = "Demande d'adhésion à la SFDC";
    };
    if (/[?&]sujet=adhesion\b/.test(window.location.search)) profil.value = ADHESION;
    profil.addEventListener("change", syncAdhesion);
    syncAdhesion();
  }

  // Formulaires (contact, adhésion) : envoi en JSON vers les fonctions Cloudflare
  document.querySelectorAll("form[data-endpoint]").forEach(function (form) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var startedAt = Date.now();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var data = {};
      new FormData(form).forEach(function (value, key) {
        if (data[key] !== undefined) {
          data[key] = [].concat(data[key], value);
        } else {
          data[key] = value;
        }
      });
      data._elapsed = Date.now() - startedAt;

      button.disabled = true;
      var label = button.textContent;
      button.textContent = "Envoi en cours…";
      status.className = "form-status";
      status.textContent = "";

      fetch(form.getAttribute("data-endpoint"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            if (!res.ok || !body.ok) throw new Error(body.error || "Erreur " + res.status);
            return body;
          });
        })
        .then(function () {
          status.className = "form-status is-ok";
          var msg = (data.profil === ADHESION && form.getAttribute("data-success-adhesion")) ||
            form.getAttribute("data-success") || "Merci, votre message a bien été envoyé.";
          status.textContent = msg;
          form.reset();
          if (profil) profil.dispatchEvent(new Event("change"));
          status.focus();
        })
        .catch(function (err) {
          status.className = "form-status is-error";
          status.textContent =
            (err && err.message && err.message.indexOf("Erreur") !== 0 ? err.message + " " : "") +
            "L'envoi n'a pas abouti. Vous pouvez réessayer ou écrire à sfdc.dentcancer@gmail.com.";
          status.focus();
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = label;
        });
    });
  });

  // Vidéos YouTube : le lecteur n'est chargé qu'au clic (youtube-nocookie.com)
  document.querySelectorAll("[data-yt]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + link.getAttribute("data-yt") + "?autoplay=1&rel=0";
      frame.title = link.getAttribute("data-yt-title") || "Vidéo YouTube";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      link.replaceWith(frame);
      frame.focus();
    });
  });

  // Bouton d'impression (fiche de liaison)
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });
})();
