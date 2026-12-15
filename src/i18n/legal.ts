/**
 * Textes des pages juridiques de NjangiApp : mentions légales, conditions d'utilisation et de vente, politique de
 * confidentialité. Projet de textes, adapté à NjangiApp (clauses propres § 3.1).
 *
 * Le français et l'anglais disent la même chose, section par section (vérifié par tests/unit/legal.test.ts, qui refuse
 * aussi tout texte entre crochets et tout « TODO »). Aucun montant n'est écrit ici : les prix sont sur la page des offres.
 *
 * Mise en forme (rendu par src/components/site/legal.tsx) : {email}, {terms}, {privacy}, {notice}, {offers} deviennent
 * des liens ; les deux numéros de téléphone officiels deviennent des liens tel:.
 */
import type { Locale } from "@/lib/routing";

export type LegalBlock = string | { list: string[] };
export type LegalSection = { id: string; title: string; body: LegalBlock[] };
export type LegalDoc = { eyebrow: string; title: string; short: string; lead: string; sections: LegalSection[] };

export type LegalTexts = {
  ui: {
    updated: string;
    draftBadge: string;
    draftText: string;
    toc: string;
    related: string;
    backToTop: string;
    acceptSignup: string;
    acceptPlans: string;
    links: Record<"email" | "terms" | "privacy" | "notice" | "offers", string>;
  };
  terms: LegalDoc;
  privacy: LegalDoc;
  notice: LegalDoc;
};

// =============================================================================================== français

export const legalFr: LegalTexts = {
  ui: {
    updated: "Dernière mise à jour : {date}",
    draftBadge: "Projet en attente de validation juridique",
    draftText: "Ce texte est un projet : l'immatriculation de la société et la relecture par un juriste sont en cours.",
    toc: "Sommaire",
    related: "Voir aussi",
    backToTop: "Haut de page",
    acceptSignup: "En créant un compte, vous acceptez les {terms} et la {privacy}.",
    acceptPlans: "En souscrivant, la réunion accepte les {terms} et la {privacy}.",
    links: {
      email: "contact@example.org",
      terms: "conditions d'utilisation et de vente",
      privacy: "politique de confidentialité",
      notice: "mentions légales",
      offers: "page des offres",
    },
  },

  // --------------------------------------------------------------------------------------------- conditions
  terms: {
    eyebrow: "Informations légales",
    title: "Conditions d'utilisation et de vente",
    short: "Conditions",
    lead: "Les règles qui encadrent l'utilisation de NjangiApp par les réunions, leur bureau et leurs membres, et la souscription aux forfaits.",
    sections: [
      {
        id: "objet",
        title: "Objet et acceptation",
        body: [
          "Les présentes conditions d'utilisation et de vente (les « Conditions ») régissent l'accès à NjangiApp et son utilisation. NjangiApp est un service de tenue des cahiers des tontines, associations et réunions : membres, séances, cotisations, tontines, prêts, secours, caisses et comptes rendus. Il est édité par ZAYRA GROUP SARL, Douala, Cameroun, et commercialisé par son enseigne Zayra Technologies (« Zayra », « nous »). Le service comprend le site, l'espace web de chaque réunion et l'application mobile Android.",
          "La création d'un compte, l'utilisation du service ou la souscription à un forfait vaut acceptation des présentes Conditions et de la {privacy}. Si vous n'acceptez pas ces Conditions, vous ne devez pas utiliser NjangiApp.",
          "Les informations sur l'éditeur figurent dans les {notice}.",
        ],
      },
      {
        id: "argent",
        title: "NjangiApp ne détient ni ne transfère l'argent des réunions",
        body: [
          "Cette clause est essentielle. NjangiApp enregistre les opérations de la réunion et leurs preuves ; il ne détient, ne reçoit, ne garde ni ne transfère jamais l'argent de la réunion ou de ses membres. Les cotisations, mises, lots, prêts, aides et sorties de caisse sont réglés entre les membres et la réunion, en espèces, par Mobile Money ou par banque, en dehors de NjangiApp.",
          "Les fonds restent sous la seule responsabilité du bureau de la réunion. Un versement enregistré dans NjangiApp, y compris avec la référence d'une transaction Mobile Money ou la photo d'un reçu, est une écriture saisie par le bureau ou par un membre : Zayra ne vérifie pas que l'argent a réellement été remis.",
          "Seul l'abonnement de la réunion à NjangiApp est payé à Zayra, dans les conditions prévues ci-dessous.",
        ],
      },
      {
        id: "comptes",
        title: "Comptes et accès",
        body: [
          "La réunion est ouverte par Zayra, qui invite son président par e-mail. Le bureau invite ensuite les membres qui doivent se connecter. Chaque personne active son compte avec le lien d'invitation, valable pour une durée limitée, et choisit son mot de passe. Un membre peut aussi être enregistré par le bureau sans avoir de compte.",
          "Vous vous engagez à fournir des informations exactes et à les tenir à jour. Votre compte est personnel : vous ne devez ni le partager ni communiquer votre mot de passe ou votre code PIN de l'application mobile. Vous êtes responsable de l'activité réalisée depuis votre compte et devez nous prévenir sans délai à {email} en cas d'utilisation frauduleuse.",
          "Les droits de chacun dépendent de son rôle dans la réunion (président, vice-président, trésorier, secrétaire, censeur, commissaire aux comptes, adhérent), attribué par le bureau.",
        ],
      },
      {
        id: "bureau",
        title: "Responsabilités du bureau de la réunion",
        body: [
          "Le bureau de la réunion est responsable des données qu'il saisit sur ses membres : identité, coordonnées, statut, cotisations, versements, prêts, avals, secours et pièces jointes. Il s'engage à :",
          {
            list: [
              "ne saisir que les données utiles à la vie de la réunion, exactes et tenues à jour ;",
              "informer les membres que leurs données sont tenues dans NjangiApp et leur indiquer la {privacy} ;",
              "répondre aux demandes des membres sur leurs données (accès, rectification, suppression) ;",
              "attribuer les rôles avec soin et retirer l'accès des personnes qui quittent le bureau ou la réunion.",
            ],
          },
          "Pour ces données, Zayra agit pour le compte de la réunion et selon ses instructions, comme le précise la {privacy}. Les règles de la réunion (montants, pénalités, ordre de passage, enchères, barème de secours, taux des prêts) sont fixées par la réunion elle-même : NjangiApp les applique telles qu'elles ont été saisies.",
        ],
      },
      {
        id: "offres",
        title: "Forfaits et prix",
        body: [
          "L'abonnement est payé par la réunion. Le prix dépend de la taille de la réunion : chaque forfait correspond à une tranche de nombre de membres actifs, en paiement mensuel ou annuel. Le contenu, le prix, la durée et la tranche de chaque forfait sont ceux affichés sur la {offers} et récapitulés avant le paiement.",
          "Le palier est déterminé selon le nombre de membres actifs de la réunion. Lorsque la réunion dépasse le plafond de sa tranche, l'ajout de nouveaux membres demande de passer au forfait de la tranche supérieure.",
          "Les prix sont indiqués en francs CFA (FCFA). Ce sont des prix nets : aucune TVA n'est facturée tant que la société n'y est pas assujettie. Zayra peut modifier ses forfaits et ses prix ; un changement de prix ne s'applique jamais à une période déjà payée.",
        ],
      },
      {
        id: "essai",
        title: "Essai gratuit",
        body: [
          "Chaque nouvelle réunion peut bénéficier d'un essai gratuit pour toute la réunion, sans limite de membres, pendant la durée indiquée sur la {offers} (30 jours à la date de mise à jour des présentes Conditions).",
          "À la fin de l'essai, aucun paiement n'est prélevé automatiquement. Si aucun forfait n'est souscrit, la réunion passe en lecture seule : ses données restent consultables et exportables, et les saisies reprennent dès la souscription.",
        ],
      },
      {
        id: "paiement",
        title: "Paiement",
        body: [
          "L'abonnement se paie par MTN Mobile Money ou Orange Money, par l'intermédiaire du prestataire de paiement Tara. Le paiement est validé sur le téléphone du payeur, selon la procédure de son opérateur. Zayra ne reçoit jamais le code secret Mobile Money, ni aucune donnée de carte bancaire.",
          "Le forfait est activé dès que le paiement est confirmé par le prestataire. Un paiement refusé, annulé ou expiré n'active aucun forfait. La référence de la transaction est conservée comme preuve du paiement.",
        ],
      },
      {
        id: "renouvellement",
        title: "Aucun renouvellement automatique",
        body: [
          "Aucun forfait ne se renouvelle automatiquement et aucun prélèvement n'est effectué sans la validation de la réunion. Chaque période est payée par une validation du payeur. Un rappel peut être adressé avant l'échéance.",
          "À l'échéance d'un forfait non renouvelé, la réunion passe en lecture seule : rien n'est supprimé, tout reste consultable et exportable, et les saisies reprennent dès le renouvellement.",
        ],
      },
      {
        id: "remboursement",
        title: "Remboursement",
        body: [
          "Le service est un contenu numérique fourni dès la confirmation du paiement : une fois le forfait activé, la somme versée n'est pas remboursable.",
          "Par exception, si la réunion ne peut pas utiliser le service pour une raison technique imputable à Zayra et le signale à {email} dans les 7 jours suivant la survenue du problème, Zayra rembourse ou prolonge le forfait d'une durée équivalente à l'interruption.",
          "En cas de double paiement ou de paiement débité sans activation du forfait, écrivez à {email} en indiquant la référence Mobile Money : nous vérifions la transaction avec le prestataire de paiement et remboursons le paiement en double.",
        ],
      },
      {
        id: "usage",
        title: "Utilisation acceptable",
        body: [
          "En utilisant NjangiApp, vous vous interdisez notamment :",
          {
            list: [
              "de partager votre compte ou d'utiliser le compte d'une autre personne ;",
              "d'utiliser des robots, scripts ou moyens automatisés pour extraire des données du service ;",
              "de contourner les protections du service ou de tenter d'accéder aux données d'une autre réunion ;",
              "d'enregistrer des opérations fictives ou de vous servir de NjangiApp pour une activité illicite, notamment la collecte d'épargne du public sans autorisation ;",
              "de saisir des contenus illicites ou portant atteinte aux droits de tiers.",
            ],
          },
        ],
      },
      {
        id: "propriete",
        title: "Propriété intellectuelle et données de la réunion",
        body: [
          "La marque NjangiApp, le logo, les textes, les guides et les logiciels appartiennent à ZAYRA GROUP SARL ou à ses concédants. L'abonnement donne à la réunion un droit d'utilisation non exclusif et non transférable du service pendant la durée du forfait. Toute reproduction non autorisée est interdite.",
          "Les données saisies par la réunion restent les siennes. Elle peut les consulter et les exporter, notamment sous forme d'états et de comptes rendus en PDF, y compris lorsqu'elle est en lecture seule.",
        ],
      },
      {
        id: "disponibilite",
        title: "Disponibilité du service",
        body: [
          "Zayra est tenue d'une obligation de moyens et fait ses meilleurs efforts pour que NjangiApp soit accessible, sans garantie de disponibilité continue. Le service peut être interrompu pour maintenance, mise à jour, incident ou cause extérieure (réseau, opérateur, hébergeur, électricité).",
          "L'application mobile garde les saisies hors connexion et les envoie dès que la connexion revient. Une saisie restée sur un téléphone perdu, réinitialisé ou déconnecté avant l'envoi peut être perdue.",
        ],
      },
      {
        id: "suspension",
        title: "Suspension et fin du service",
        body: [
          "En cas de manquement aux présentes Conditions, Zayra informe d'abord le bureau ou la personne concernée, qui peut présenter ses observations, avant toute suspension, sauf urgence ou manquement grave (fraude, atteinte à la sécurité, activité illicite).",
          "Si Zayra arrête le service sans faute de la réunion, la part du prix correspondant à la période restante est remboursée au prorata, et la réunion peut exporter ses données avant l'arrêt.",
          "Le bureau peut demander la fermeture de l'espace de la réunion à tout moment en écrivant à {email}. Le sort des données est décrit dans la {privacy}.",
        ],
      },
      {
        id: "responsabilite",
        title: "Responsabilité",
        body: [
          "Dans les limites permises par la loi applicable, Zayra n'est pas responsable :",
          {
            list: [
              "de la garde, de la remise ou de l'usage de l'argent de la réunion, qui ne passe jamais par NjangiApp ;",
              "de l'exactitude des opérations et des données saisies par le bureau ou les membres ;",
              "des décisions de la réunion et de l'application de ses règles telles qu'elles ont été saisies ;",
              "des interruptions dues au réseau, à l'opérateur, au prestataire de paiement ou à l'appareil de l'utilisateur.",
            ],
          },
          "Lorsque sa responsabilité est engagée, elle est limitée au montant payé par la réunion au cours des 12 mois précédant l'événement à l'origine du dommage, sauf faute lourde ou intentionnelle et sauf disposition légale impérative contraire.",
        ],
      },
      {
        id: "modifications",
        title: "Modification des Conditions",
        body: [
          "Zayra peut modifier les présentes Conditions, par exemple pour suivre l'évolution du service ou de la réglementation. La date de dernière mise à jour figure en haut de cette page. Les changements importants sont annoncés par e-mail ou dans le service au moins 30 jours avant leur entrée en vigueur, sauf obligation légale ou motif de sécurité imposant un délai plus court.",
        ],
      },
      {
        id: "droit",
        title: "Droit applicable et litiges",
        body: [
          "Les présentes Conditions sont soumises au droit camerounais.",
          "En cas de difficulté, écrivez d'abord à {email} : nous recherchons avec vous une solution amiable pendant 30 jours. À défaut d'accord dans ce délai, le litige est porté devant les tribunaux compétents de Douala (Cameroun), sous réserve des règles impératives applicables.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["Pour toute question sur ces Conditions : {email}, ou par téléphone au +237 6XX XX XX XX ou au +237 6YY YY YY YY."],
      },
    ],
  },

  // --------------------------------------------------------------------------------------------- confidentialité
  privacy: {
    eyebrow: "Informations légales",
    title: "Politique de confidentialité",
    short: "Confidentialité",
    lead: "Quelles données NjangiApp traite, pour qui, pourquoi, avec quels prestataires, combien de temps, et comment exercer vos droits.",
    sections: [
      {
        id: "responsable",
        title: "Responsable du traitement",
        body: [
          "NjangiApp est édité par ZAYRA GROUP SARL, société à responsabilité limitée au capital de 900 000 FCFA, siège à Douala (Cameroun), par son enseigne Zayra Technologies. Selon les données, deux situations existent :",
          {
            list: [
              "Données des membres saisies par la réunion (identité, coordonnées, statut, cotisations, versements, prêts, avals, secours, présences, pièces jointes) : la réunion, représentée par son bureau, est responsable du traitement. Zayra agit pour son compte, comme sous-traitant, et selon ses instructions.",
              "Comptes de connexion, abonnement de la réunion, paiements de l'abonnement, sécurité et journaux techniques : ZAYRA GROUP SARL est responsable du traitement.",
            ],
          },
          "Un membre qui souhaite exercer ses droits sur les données tenues par sa réunion s'adresse d'abord à son bureau. Zayra aide le bureau à y répondre et transmet au bureau toute demande qu'elle reçoit directement.",
          "Référent pour les données personnelles : ZAYRA GROUP SARL, joignable à {email} (objet : Données personnelles).",
        ],
      },
      {
        id: "cadre",
        title: "Cadre légal",
        body: [
          "Les données sont traitées conformément à la loi n° 2024/017 du 23 décembre 2024 relative à la protection des données à caractère personnel au Cameroun et aux textes pris pour son application.",
          "ZAYRA GROUP SARL s'engage à accomplir les formalités prévues par cette loi auprès de l'autorité de protection des données et encadre par contrat chaque transfert de données hors du Cameroun.",
        ],
      },
      {
        id: "donnees",
        title: "Données collectées",
        body: [
          "Seules les données nécessaires au fonctionnement de NjangiApp sont collectées :",
          {
            list: [
              "Compte de connexion : nom complet, adresse e-mail, téléphone (facultatif), mot de passe (conservé uniquement sous forme hachée), langue, date de la dernière connexion, réunions et rôles.",
              "Membres de la réunion, saisis par le bureau : nom, numéro de membre, e-mail et téléphone (facultatifs), rôles, statut (actif, suspendu, démissionnaire, exclu, décédé) et date d'adhésion.",
              "Opérations de la réunion : séances, présences et comptes rendus ; cotisations et échéances ; versements (montant, moyen de paiement déclaré, référence de transaction indiquée, note, photo du reçu) ; tontines, tours, enchères et tirages au sort ; prêts, échéanciers et avaliseurs ; secours et cotisations exceptionnelles (nature et date de l'événement, note, pièce jointe) ; entrées, sorties de caisse et leurs approbations ; règles de la réunion.",
              "Invitations et réinitialisations : adresse e-mail invitée et empreinte du lien, jamais le lien lui-même.",
              "Abonnement de la réunion : forfait, dates de début et de fin et, pour un paiement en ligne, le numéro payeur, l'opérateur, la référence Mobile Money et le statut de la transaction.",
              "Données techniques : journal d'audit des écritures (utilisateur, action, date, adresse IP, accès du support marqué comme tel) et journaux du serveur.",
              "Messages : contenu des e-mails que vous adressez à l'équipe.",
            ],
          },
          "NjangiApp ne collecte ni code secret Mobile Money, ni donnée de carte bancaire, ni géolocalisation de l'appareil. Le bureau ne doit saisir dans les notes et pièces jointes que ce qui est utile à la réunion, et éviter les informations de santé.",
        ],
      },
      {
        id: "finalites",
        title: "Finalités et bases légales",
        body: [
          "Chaque traitement repose sur une base légale :",
          {
            list: [
              "Tenir les cahiers de la réunion pour son compte : exécution du contrat conclu avec la réunion, selon ses instructions.",
              "Créer et sécuriser les comptes, authentifier les utilisateurs, envoyer les e-mails de service (invitation, réinitialisation du mot de passe) : exécution des {terms}.",
              "Gérer l'abonnement, traiter les paiements et conserver les justificatifs : exécution du contrat et obligations légales, notamment comptables.",
              "Assurer la sécurité, prévenir la fraude et tenir le journal d'audit : intérêt légitime de Zayra et des réunions à protéger le service et leurs données.",
              "Envoyer des notifications facultatives, si elles sont proposées : consentement, retirable à tout moment.",
            ],
          },
          "Zayra n'envoie aucune prospection commerciale sans un consentement distinct et ne vend jamais les données.",
        ],
      },
      {
        id: "destinataires",
        title: "Destinataires et sous-traitants",
        body: [
          "Dans une réunion, chacun voit selon son rôle : les membres du bureau ont accès aux données utiles à leur fonction, un adhérent voit sa propre situation, ses noms, ses prêts et les comptes rendus. Les données d'une réunion ne sont jamais visibles d'une autre réunion.",
          "Le personnel habilité de Zayra n'accède aux données d'une réunion que pour le support ou la sécurité ; chaque accès du support est inscrit au journal d'audit et visible du président.",
          "Zayra fait appel aux prestataires suivants, qui traitent les données pour son compte et selon ses instructions :",
          {
            list: [
              "Contabo GmbH (Munich, Allemagne) : hébergement des serveurs, des bases de données et des pièces jointes, dans un centre de données situé au Royaume-Uni.",
              "Brevo (France, Union européenne) : envoi des e-mails de service (invitations, réinitialisation du mot de passe).",
              "Tara et les opérateurs MTN Mobile Money et Orange Money : paiement de l'abonnement de la réunion, selon leurs propres conditions.",
            ],
          },
          "NjangiApp n'utilise aucun service d'intelligence artificielle, aucun outil de mesure d'audience et aucune régie publicitaire. Lorsqu'un membre du bureau partage un lien d'invitation par WhatsApp ou une autre messagerie, il le fait depuis son propre téléphone, sous sa responsabilité.",
          "Les données peuvent être communiquées aux autorités lorsque la loi l'exige.",
        ],
      },
      {
        id: "transferts",
        title: "Transferts hors du Cameroun",
        body: [
          "Les données sont hébergées hors du Cameroun, au Royaume-Uni, sur les serveurs de Contabo GmbH. Les adresses e-mail des destinataires et le contenu des e-mails de service passent par Brevo, en France.",
          "Pour encadrer ces transferts, Zayra limite les données transmises au strict nécessaire, chiffre les échanges (HTTPS), restreint l'accès au personnel habilité, encadre chaque prestataire par contrat et accomplit les formalités prévues par la loi n° 2024/017 auprès de l'autorité compétente.",
        ],
      },
      {
        id: "conservation",
        title: "Durées de conservation",
        body: [
          "Les données sont conservées pendant la durée nécessaire aux finalités ci-dessus, puis supprimées ou anonymisées :",
          {
            list: [
              "Compte de connexion : pendant la vie du compte, puis 3 ans après la dernière activité ; suppression sur demande, sous réserve des obligations légales.",
              "Données de la réunion : pendant la vie de l'espace de la réunion, lecture seule comprise, puis 3 ans après sa dernière activité, ou plus tôt sur demande du bureau, après une possibilité d'export.",
              "Paiements de l'abonnement et justificatifs : 10 ans, durée de conservation des pièces comptables.",
              "Liens d'invitation : valables 72 heures ; liens de réinitialisation du mot de passe : valables 60 minutes. Jetons de session : 30 jours au plus.",
              "Journaux du serveur : 6 mois. Journal d'audit : 12 mois.",
              "Messages adressés à l'équipe : 3 ans après le dernier échange.",
            ],
          },
        ],
      },
      {
        id: "securite",
        title: "Sécurité",
        body: [
          "Zayra met en œuvre des mesures techniques et organisationnelles adaptées, notamment :",
          {
            list: [
              "chiffrement des échanges (HTTPS) et mots de passe hachés (Argon2) ;",
              "isolation des données par réunion, chaque réunion ayant sa propre adresse et son propre espace ;",
              "droits limités selon le rôle, et approbation par deux membres du bureau pour les sorties d'argent enregistrées ;",
              "journal d'audit des écritures, qui ne peut être ni modifié ni effacé par l'application ;",
              "dans l'application mobile : jetons de session dans le stockage sécurisé de l'appareil et déverrouillage par code PIN ;",
              "accès aux serveurs limité au personnel habilité et sauvegardes régulières.",
            ],
          },
          "En cas de violation de données susceptible de présenter un risque, Zayra en informe sans délai la réunion concernée et l'autorité compétente, dans les conditions prévues par la loi.",
        ],
      },
      {
        id: "droits",
        title: "Vos droits",
        body: [
          "Vous disposez, dans les conditions prévues par la loi, des droits d'accès, de rectification, de suppression, d'opposition, de portabilité et de retrait du consentement.",
          "Pour les données tenues par votre réunion, adressez-vous d'abord à son bureau. Pour votre compte de connexion, ou si le bureau ne répond pas, écrivez à {email} depuis l'adresse liée à votre compte. Nous pouvons vous demander de confirmer votre identité.",
          "Nous répondons dans un délai d'un mois à compter de la réception de la demande. Pour une demande complexe, ce délai peut être prolongé une fois d'un mois : nous vous en informons alors. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l'autorité de protection des données à caractère personnel instituée par la loi n° 2024/017.",
        ],
      },
      {
        id: "stockage",
        title: "Cookies et stockage local",
        body: [
          "NjangiApp n'utilise ni cookie publicitaire, ni traceur tiers, ni outil de mesure d'audience.",
          "Seul un stockage technique, nécessaire au service, est utilisé :",
          {
            list: [
              "sur le site : jetons de session dans le stockage local du navigateur, propres à chaque adresse de réunion et effacés à la déconnexion ; copie temporaire des pages consultées pendant la session ; préférence d'affichage du menu ;",
              "dans l'application mobile : jetons de session dans le stockage sécurisé de l'appareil, et copie des données de la réunion pour travailler hors connexion.",
            ],
          },
          "Ces éléments sont indispensables au fonctionnement et ne demandent pas de consentement préalable. Vous pouvez les effacer depuis les réglages de votre navigateur ou de votre appareil, ce qui vous déconnecte.",
        ],
      },
      {
        id: "mineurs",
        title: "Mineurs",
        body: [
          "NjangiApp s'adresse aux membres adultes des réunions. Si une réunion enregistre un mineur, par exemple un nom tenu pour un enfant, le bureau le fait sous sa responsabilité, avec l'accord de son représentant légal, qui exerce ses droits auprès du bureau ou à {email}.",
        ],
      },
      {
        id: "modifications",
        title: "Modification de cette politique",
        body: [
          "Cette politique peut évoluer, par exemple en cas de nouveau prestataire ou de changement de la réglementation. La date de dernière mise à jour figure en haut de cette page. En cas de changement important, les réunions en sont informées par e-mail ou dans le service.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["Pour toute question sur vos données ou cette politique : {email}, avec l'objet « Données personnelles »."],
      },
    ],
  },

  // --------------------------------------------------------------------------------------------- mentions légales
  notice: {
    eyebrow: "Informations légales",
    title: "Mentions légales",
    short: "Mentions légales",
    lead: "L'éditeur, l'hébergeur et les crédits du site et de l'application NjangiApp.",
    sections: [
      {
        id: "editeur",
        title: "Éditeur",
        body: [
          "NjangiApp est édité par ZAYRA GROUP SARL. Le produit est commercialisé par son enseigne Zayra Technologies et développé par Horus-Lab, le laboratoire de Zayra Technologies.",
          {
            list: [
              "Raison sociale : ZAYRA GROUP SARL, société à responsabilité limitée au capital de 900 000 FCFA",
              "Siège : Douala, Cameroun",
              "Téléphone : +237 6XX XX XX XX / +237 6YY YY YY YY",
              "E-mail : {email}",
              "Site du groupe : zayra-technologies.com",
            ],
          },
        ],
      },
      {
        id: "publication",
        title: "Directeur de la publication",
        body: ["Le directeur de la publication est le gérant de ZAYRA GROUP SARL."],
      },
      {
        id: "hebergeur",
        title: "Hébergeur",
        body: [
          {
            list: [
              "Contabo GmbH",
              "Adresse : Welfenstrasse 22, 81541 Munich, Allemagne",
              "Site : contabo.com",
              "Les serveurs de NjangiApp sont situés au Royaume-Uni.",
            ],
          },
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["Pour toute question ou réclamation : {email}. Les demandes relatives aux données personnelles sont traitées selon la {privacy}."],
      },
      {
        id: "propriete",
        title: "Propriété intellectuelle",
        body: [
          "La marque NjangiApp, le logo, les textes, contenus, guides et logiciels appartiennent à ZAYRA GROUP SARL ou à ses concédants. Toute reproduction non autorisée est interdite, comme le précisent les {terms}.",
        ],
      },
      {
        id: "credits",
        title: "Crédits",
        body: [
          {
            list: [
              "Vidéo de la page d'accueil : Christian Bardot et Murisiku Amure, Pexels (licence Pexels).",
              "Polices de caractères : Inter et Montserrat, licence SIL Open Font License 1.1.",
              "Icônes du site : Lucide, licence ISC.",
            ],
          },
        ],
      },
    ],
  },
};

// =============================================================================================== English (British)

export const legalEn: LegalTexts = {
  ui: {
    updated: "Last updated: {date}",
    draftBadge: "Draft pending legal review",
    draftText: "This text is a draft: the company's registration and a review by a lawyer are under way.",
    toc: "Contents",
    related: "See also",
    backToTop: "Back to top",
    acceptSignup: "By creating an account, you accept the {terms} and the {privacy}.",
    acceptPlans: "By subscribing, the association accepts the {terms} and the {privacy}.",
    links: {
      email: "contact@example.org",
      terms: "terms of use and sale",
      privacy: "privacy policy",
      notice: "legal notice",
      offers: "plans page",
    },
  },

  terms: {
    eyebrow: "Legal information",
    title: "Terms of use and sale",
    short: "Terms",
    lead: "The rules for using NjangiApp by associations, their committee and their members, and for subscribing to a plan.",
    sections: [
      {
        id: "objet",
        title: "Purpose and acceptance",
        body: [
          "These terms of use and sale (the \"Terms\") govern access to and use of NjangiApp. NjangiApp is a record-keeping service for rotating savings groups (tontines), associations and meetings: members, sessions, contributions, tontines, loans, solidarity aid, funds and minutes. It is published by ZAYRA GROUP SARL, Douala, Cameroon, and marketed by its Zayra Technologies brand (\"Zayra\", \"we\"). The service includes the website, each association's web space and the Android mobile app.",
          "Creating an account, using the service or subscribing to a plan means you accept these Terms and the {privacy}. If you do not accept these Terms, you must not use NjangiApp.",
          "Information about the publisher is set out in the {notice}.",
        ],
      },
      {
        id: "argent",
        title: "NjangiApp never holds or transfers the associations' money",
        body: [
          "This clause is essential. NjangiApp records the association's operations and their evidence; it never holds, receives, keeps or transfers the money of the association or its members. Contributions, stakes, payouts, loans, aid and withdrawals are settled between the members and the association, in cash, by Mobile Money or through a bank, outside NjangiApp.",
          "The funds remain the sole responsibility of the association's committee. A payment recorded in NjangiApp, including one with a Mobile Money transaction reference or a photo of a receipt, is an entry made by the committee or a member: Zayra does not check that the money was actually handed over.",
          "Only the association's subscription to NjangiApp is paid to Zayra, under the conditions set out below.",
        ],
      },
      {
        id: "comptes",
        title: "Accounts and access",
        body: [
          "The association is opened by Zayra, which invites its president by email. The committee then invites the members who need to sign in. Each person activates their account with the invitation link, valid for a limited time, and chooses a password. A member may also be recorded by the committee without having an account.",
          "You undertake to provide accurate information and keep it up to date. Your account is personal: you must not share it or disclose your password or your mobile app PIN. You are responsible for activity carried out from your account and must tell us without delay at {email} if it is used fraudulently.",
          "Each person's rights depend on their role in the association (president, vice-president, treasurer, secretary, censor, auditor, member), assigned by the committee.",
        ],
      },
      {
        id: "bureau",
        title: "Responsibilities of the association's committee",
        body: [
          "The association's committee is responsible for the data it enters about its members: identity, contact details, status, contributions, payments, loans, guarantees, solidarity aid and attachments. It undertakes:",
          {
            list: [
              "to enter only data that is useful to the life of the association, accurate and kept up to date;",
              "to inform members that their data is kept in NjangiApp and point them to the {privacy};",
              "to answer members' requests about their data (access, correction, deletion);",
              "to assign roles with care and remove access for people who leave the committee or the association.",
            ],
          },
          "For this data, Zayra acts on behalf of the association and on its instructions, as set out in the {privacy}. The association's rules (amounts, penalties, rotation order, auctions, aid scale, loan rates) are set by the association itself: NjangiApp applies them as they have been entered.",
        ],
      },
      {
        id: "offres",
        title: "Plans and prices",
        body: [
          "The subscription is paid by the association. The price depends on the size of the association: each plan matches a band of active members, paid monthly or yearly. The content, price, duration and band of each plan are those shown on the {offers} and summarised before payment.",
          "The band is set by the number of active members of the association. When the association goes over the ceiling of its band, adding new members requires moving to the plan for the next band.",
          "Prices are shown in CFA francs (FCFA). They are net prices: no VAT is charged while the company is not registered for it. Zayra may change its plans and prices; a price change never applies to a period already paid.",
        ],
      },
      {
        id: "essai",
        title: "Free trial",
        body: [
          "Each new association may have a free trial for the whole association, with no member limit, for the period shown on the {offers} (30 days on the date these Terms were last updated).",
          "At the end of the trial, no payment is taken automatically. If no plan is chosen, the association becomes read-only: its data remains viewable and exportable, and entries resume as soon as a plan is taken.",
        ],
      },
      {
        id: "paiement",
        title: "Payment",
        body: [
          "The subscription is paid by MTN Mobile Money or Orange Money, through the payment provider Tara. The payment is approved on the payer's phone, following their operator's procedure. Zayra never receives the Mobile Money PIN or any bank card data.",
          "The plan is activated as soon as the payment is confirmed by the provider. A refused, cancelled or expired payment activates no plan. The transaction reference is kept as proof of payment.",
        ],
      },
      {
        id: "renouvellement",
        title: "No automatic renewal",
        body: [
          "No plan renews automatically and no payment is taken without the association's approval. Each period is paid through the payer's approval. A reminder may be sent before the end date.",
          "When a plan ends without renewal, the association becomes read-only: nothing is deleted, everything remains viewable and exportable, and entries resume as soon as the plan is renewed.",
        ],
      },
      {
        id: "remboursement",
        title: "Refunds",
        body: [
          "The service is digital content supplied as soon as payment is confirmed: once the plan is activated, the amount paid is not refundable.",
          "As an exception, if the association cannot use the service for a technical reason attributable to Zayra and reports it to {email} within 7 days of the problem occurring, Zayra refunds or extends the plan by a period equal to the interruption.",
          "In the event of a double payment, or a payment debited without the plan being activated, email {email} with the Mobile Money reference: we check the transaction with the payment provider and refund the duplicate payment.",
        ],
      },
      {
        id: "usage",
        title: "Acceptable use",
        body: [
          "When using NjangiApp, you must not, in particular:",
          {
            list: [
              "share your account or use another person's account;",
              "use robots, scripts or automated means to extract data from the service;",
              "circumvent the service's protections or try to access another association's data;",
              "record fictitious operations or use NjangiApp for any unlawful activity, including collecting savings from the public without authorisation;",
              "enter unlawful content or content that infringes the rights of others.",
            ],
          },
        ],
      },
      {
        id: "propriete",
        title: "Intellectual property and the association's data",
        body: [
          "The NjangiApp trade mark, logo, texts, guides and software belong to ZAYRA GROUP SARL or its licensors. The subscription gives the association a non-exclusive, non-transferable right to use the service for the duration of the plan. Any unauthorised reproduction is prohibited.",
          "The data entered by the association remains its own. It may view and export it, in particular as statements and minutes in PDF, including while it is read-only.",
        ],
      },
      {
        id: "disponibilite",
        title: "Service availability",
        body: [
          "Zayra is bound by an obligation of means and makes its best efforts to keep NjangiApp available, without any guarantee of continuous availability. The service may be interrupted for maintenance, updates, incidents or external causes (network, operator, host, electricity).",
          "The mobile app keeps entries offline and sends them as soon as the connection returns. An entry left on a phone that is lost, reset or signed out before sending may be lost.",
        ],
      },
      {
        id: "suspension",
        title: "Suspension and end of service",
        body: [
          "In the event of a breach of these Terms, Zayra first informs the committee or the person concerned, who may present their observations, before any suspension, except in an emergency or a serious breach (fraud, security breach, unlawful activity).",
          "If Zayra ends the service through no fault of the association, the part of the price for the remaining period is refunded pro rata, and the association may export its data before the service ends.",
          "The committee may ask for the association's space to be closed at any time by emailing {email}. What happens to the data is described in the {privacy}.",
        ],
      },
      {
        id: "responsabilite",
        title: "Liability",
        body: [
          "To the extent permitted by applicable law, Zayra is not liable for:",
          {
            list: [
              "the custody, handing over or use of the association's money, which never goes through NjangiApp;",
              "the accuracy of the operations and data entered by the committee or the members;",
              "the association's decisions and the application of its rules as they have been entered;",
              "interruptions caused by the network, the operator, the payment provider or the user's device.",
            ],
          },
          "Where Zayra is liable, its liability is limited to the amount paid by the association in the 12 months before the event giving rise to the damage, except in the case of gross negligence or wilful misconduct and subject to mandatory legal provisions.",
        ],
      },
      {
        id: "modifications",
        title: "Changes to these Terms",
        body: [
          "Zayra may change these Terms, for example to follow changes in the service or in the law. The date of the last update appears at the top of this page. Significant changes are announced by email or in the service at least 30 days before they take effect, unless a legal obligation or a security reason requires a shorter notice.",
        ],
      },
      {
        id: "droit",
        title: "Governing law and disputes",
        body: [
          "These Terms are governed by Cameroonian law.",
          "If a difficulty arises, first email {email}: we will seek an amicable solution with you for 30 days. Failing agreement within that period, the dispute will be brought before the competent courts of Douala (Cameroon), subject to applicable mandatory rules.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["For any question about these Terms: {email}, or by phone on +237 6XX XX XX XX or +237 6YY YY YY YY."],
      },
    ],
  },

  privacy: {
    eyebrow: "Legal information",
    title: "Privacy policy",
    short: "Privacy",
    lead: "What data NjangiApp processes, for whom, why, with which providers, for how long, and how to exercise your rights.",
    sections: [
      {
        id: "responsable",
        title: "Data controller",
        body: [
          "NjangiApp is published by ZAYRA GROUP SARL, a limited liability company with a share capital of 900,000 FCFA, registered office in Douala (Cameroon), through its Zayra Technologies brand. Depending on the data, there are two situations:",
          {
            list: [
              "Members' data entered by the association (identity, contact details, status, contributions, payments, loans, guarantees, solidarity aid, attendance, attachments): the association, represented by its committee, is the data controller. Zayra acts on its behalf, as a processor, and on its instructions.",
              "Sign-in accounts, the association's subscription, subscription payments, security and technical logs: ZAYRA GROUP SARL is the data controller.",
            ],
          },
          "A member who wishes to exercise their rights over data kept by their association should first contact its committee. Zayra helps the committee to respond and forwards to the committee any request it receives directly.",
          "Personal data contact: ZAYRA GROUP SARL, at {email} (subject: Personal data).",
        ],
      },
      {
        id: "cadre",
        title: "Legal framework",
        body: [
          "Data is processed in accordance with Law No. 2024/017 of 23 December 2024 on the protection of personal data in Cameroon and its implementing texts.",
          "ZAYRA GROUP SARL undertakes to complete the formalities required by this law with the data protection authority and covers every transfer of data outside Cameroon by contract.",
        ],
      },
      {
        id: "donnees",
        title: "Data collected",
        body: [
          "Only the data needed for NjangiApp to work is collected:",
          {
            list: [
              "Sign-in account: full name, email address, phone number (optional), password (stored only in hashed form), language, date of last sign-in, associations and roles.",
              "Members of the association, entered by the committee: name, member number, email and phone (optional), roles, status (active, suspended, resigned, excluded, deceased) and joining date.",
              "Operations of the association: sessions, attendance and minutes; contributions and instalments; payments (amount, declared payment method, transaction reference given, note, photo of the receipt); tontines, turns, auctions and draws; loans, schedules and guarantors; solidarity aid and special levies (type and date of the event, note, attachment); income, withdrawals and their approvals; the association's rules.",
              "Invitations and password resets: invited email address and a fingerprint of the link, never the link itself.",
              "The association's subscription: plan, start and end dates and, for an online payment, the payer's number, the operator, the Mobile Money reference and the transaction status.",
              "Technical data: audit log of entries (user, action, date, IP address, support access marked as such) and server logs.",
              "Messages: the content of emails you send to the team.",
            ],
          },
          "NjangiApp collects no Mobile Money PIN, no bank card data and no device location. The committee should only enter in notes and attachments what is useful to the association, and avoid health information.",
        ],
      },
      {
        id: "finalites",
        title: "Purposes and legal bases",
        body: [
          "Each processing operation has a legal basis:",
          {
            list: [
              "Keeping the association's records on its behalf: performance of the contract with the association, on its instructions.",
              "Creating and securing accounts, authenticating users, sending service emails (invitation, password reset): performance of the {terms}.",
              "Managing the subscription, processing payments and keeping receipts: performance of the contract and legal obligations, in particular accounting.",
              "Ensuring security, preventing fraud and keeping the audit log: legitimate interest of Zayra and the associations in protecting the service and their data.",
              "Sending optional notifications, if offered: consent, which can be withdrawn at any time.",
            ],
          },
          "Zayra sends no marketing without separate consent and never sells data.",
        ],
      },
      {
        id: "destinataires",
        title: "Recipients and processors",
        body: [
          "Within an association, each person sees according to their role: committee members can access the data needed for their function, a member sees their own position, their shares, their loans and the minutes. One association's data is never visible to another association.",
          "Authorised Zayra staff access an association's data only for support or security; each support access is recorded in the audit log and visible to the president.",
          "Zayra uses the following providers, who process data on its behalf and on its instructions:",
          {
            list: [
              "Contabo GmbH (Munich, Germany): hosting of servers, databases and attachments, in a data centre located in the United Kingdom.",
              "Brevo (France, European Union): sending service emails (invitations, password reset).",
              "Tara and the operators MTN Mobile Money and Orange Money: payment of the association's subscription, under their own terms.",
            ],
          },
          "NjangiApp uses no artificial intelligence service, no audience measurement tool and no advertising network. When a committee member shares an invitation link by WhatsApp or another messaging app, they do so from their own phone, under their own responsibility.",
          "Data may be disclosed to the authorities where the law requires it.",
        ],
      },
      {
        id: "transferts",
        title: "Transfers outside Cameroon",
        body: [
          "Data is hosted outside Cameroon, in the United Kingdom, on Contabo GmbH's servers. Recipients' email addresses and the content of service emails go through Brevo, in France.",
          "To safeguard these transfers, Zayra limits the data transmitted to what is strictly necessary, encrypts exchanges (HTTPS), restricts access to authorised staff, binds each provider by contract and completes the formalities required by Law No. 2024/017 with the competent authority.",
        ],
      },
      {
        id: "conservation",
        title: "Retention periods",
        body: [
          "Data is kept for as long as needed for the purposes above, then deleted or anonymised:",
          {
            list: [
              "Sign-in account: for the life of the account, then 3 years after the last activity; deletion on request, subject to legal obligations.",
              "The association's data: for the life of the association's space, read-only period included, then 3 years after its last activity, or earlier at the committee's request, after an opportunity to export.",
              "Subscription payments and receipts: 10 years, the retention period for accounting records.",
              "Invitation links: valid for 72 hours; password reset links: valid for 60 minutes. Session tokens: 30 days at most.",
              "Server logs: 6 months. Audit log: 12 months.",
              "Messages sent to the team: 3 years after the last exchange.",
            ],
          },
        ],
      },
      {
        id: "securite",
        title: "Security",
        body: [
          "Zayra applies appropriate technical and organisational measures, in particular:",
          {
            list: [
              "encrypted exchanges (HTTPS) and hashed passwords (Argon2);",
              "data isolated by association, each association having its own address and its own space;",
              "rights limited by role, and approval by two committee members for recorded withdrawals of money;",
              "an audit log of entries, which the application cannot modify or delete;",
              "in the mobile app: session tokens in the device's secure storage and unlocking by PIN;",
              "server access limited to authorised staff and regular backups.",
            ],
          },
          "In the event of a data breach likely to present a risk, Zayra informs the association concerned and the competent authority without delay, under the conditions laid down by law.",
        ],
      },
      {
        id: "droits",
        title: "Your rights",
        body: [
          "Under the conditions laid down by law, you have the rights of access, correction, deletion, objection, portability and withdrawal of consent.",
          "For data kept by your association, first contact its committee. For your sign-in account, or if the committee does not respond, email {email} from the address linked to your account. We may ask you to confirm your identity.",
          "We reply within one month of receiving the request. For a complex request, this period may be extended once by one month: we will tell you if so. If you believe your rights are not being respected, you may refer the matter to the personal data protection authority established by Law No. 2024/017.",
        ],
      },
      {
        id: "stockage",
        title: "Cookies and local storage",
        body: [
          "NjangiApp uses no advertising cookies, no third-party trackers and no audience measurement tools.",
          "Only technical storage, needed for the service, is used:",
          {
            list: [
              "on the website: session tokens in the browser's local storage, specific to each association address and cleared on sign-out; a temporary copy of pages viewed during the session; the menu display preference;",
              "in the mobile app: session tokens in the device's secure storage, and a copy of the association's data for working offline.",
            ],
          },
          "These items are essential for the service to work and do not require prior consent. You can clear them in your browser or device settings, which signs you out.",
        ],
      },
      {
        id: "mineurs",
        title: "Minors",
        body: [
          "NjangiApp is intended for adult members of associations. If an association records a minor, for example a share held for a child, the committee does so under its own responsibility, with the consent of the child's legal representative, who exercises their rights with the committee or at {email}.",
        ],
      },
      {
        id: "modifications",
        title: "Changes to this policy",
        body: [
          "This policy may change, for example when a new provider is used or the law changes. The date of the last update appears at the top of this page. In the event of a significant change, associations are informed by email or in the service.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["For any question about your data or this policy: {email}, with the subject \"Personal data\"."],
      },
    ],
  },

  notice: {
    eyebrow: "Legal information",
    title: "Legal notice",
    short: "Legal notice",
    lead: "The publisher, host and credits of the NjangiApp website and app.",
    sections: [
      {
        id: "editeur",
        title: "Publisher",
        body: [
          "NjangiApp is published by ZAYRA GROUP SARL. The product is marketed by its Zayra Technologies brand and built by Horus-Lab, the Zayra Technologies lab.",
          {
            list: [
              "Company name: ZAYRA GROUP SARL, limited liability company (SARL) with a share capital of 900,000 FCFA",
              "Registered office: Douala, Cameroon",
              "Phone: +237 6XX XX XX XX / +237 6YY YY YY YY",
              "Email: {email}",
              "Group website: zayra-technologies.com",
            ],
          },
        ],
      },
      {
        id: "publication",
        title: "Publication director",
        body: ["The publication director is the manager (gérant) of ZAYRA GROUP SARL."],
      },
      {
        id: "hebergeur",
        title: "Host",
        body: [
          {
            list: [
              "Contabo GmbH",
              "Address: Welfenstrasse 22, 81541 Munich, Germany",
              "Website: contabo.com",
              "NjangiApp's servers are located in the United Kingdom.",
            ],
          },
        ],
      },
      {
        id: "contact",
        title: "Contact",
        body: ["For any question or complaint: {email}. Requests about personal data are handled under the {privacy}."],
      },
      {
        id: "propriete",
        title: "Intellectual property",
        body: [
          "The NjangiApp trade mark, logo, texts, content, guides and software belong to ZAYRA GROUP SARL or its licensors. Any unauthorised reproduction is prohibited, as set out in the {terms}.",
        ],
      },
      {
        id: "credits",
        title: "Credits",
        body: [
          {
            list: [
              "Home page video: Christian Bardot and Murisiku Amure, Pexels (Pexels licence).",
              "Typefaces: Inter and Montserrat, SIL Open Font License 1.1.",
              "Website icons: Lucide, ISC licence.",
            ],
          },
        ],
      },
    ],
  },
};

export const legalTexts: Record<Locale, LegalTexts> = { fr: legalFr, en: legalEn };
