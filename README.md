# Scellé

> Envoyer un fichier sensible par un simple lien, chiffré dans le navigateur avant de partir : le serveur qui le transporte ne peut jamais le lire.

**Étude de concept** en chiffrement, conçue et prototypée par Mohamed Jirari, étudiant en réseaux et télécoms.

**[Voir la page et essayer la démo](https://mohjir25.github.io/scelle/)**

![Aperçu de la page Scellé](docs/apercu.png)

## Le problème

Contrats, fiches de paie, pièces d'identité : chaque jour, des documents sensibles passent par des services de transfert qui les reçoivent en clair.

- **Gardé trop longtemps.** Le fichier reste stocké bien après son téléchargement.
- **Lu en chemin ?.** On ne sait pas qui peut le lire au passage.
- **Des outils qui font peur.** Le chiffrement existant décourage les non-spécialistes.

## L'idée

Chiffrer le fichier sur l'ordinateur de l'expéditeur, mettre la clé dans le lien, et ne confier au serveur qu'un bloc illisible qui s'efface après le premier téléchargement.

## Comment ça marcherait

Toute l'astuce tient dans le lien : la partie après le « # » n'est jamais envoyée au serveur par le navigateur. C'est là que voyage la clé.

1. **Choisir.** L'expéditeur dépose son fichier et choisit sa durée de vie : un téléchargement, ou 24 heures.
2. **Chiffrer sur place.** Le navigateur fabrique une clé et chiffre le fichier (AES-GCM) avant tout envoi. Le serveur ne reçoit qu'un bloc illisible.
3. **Partager.** Le lien contient l'adresse du bloc et, après le « # », la clé. On l'envoie par le moyen de son choix.
4. **Ouvrir une fois.** Le navigateur du destinataire télécharge le bloc, le déchiffre avec la clé du lien, puis le serveur l'efface.

- **Le fragment du lien.** Les navigateurs n'envoient jamais au serveur la partie d'une adresse placée après le « # ». La clé y est donc à l'abri du serveur.
- **AES-GCM, intégré au navigateur.** Le chiffrement utilise l'outil cryptographique déjà présent dans les navigateurs modernes : aucune bibliothèque à ajouter, et une vérification d'intégrité incluse.
- **Ce qui reste à garantir.** La sécurité repose sur le canal utilisé pour envoyer le lien et sur le code servi par le site. C'est ce qu'il faudrait faire auditer.

## La démo

Ici, le chiffrement est réel : votre navigateur crée une clé et chiffre le message en AES-GCM. Essayez aussi de le modifier en chemin.

![Démonstration interactive de Scellé](docs/demo.png)

*Rien ne quitte cette page : le serveur et le destinataire sont simulés.*

## Mon travail

J'ai conçu le schéma de chiffrement de bout en bout et je l'ai éprouvé dans un prototype qui chiffre réellement dans le navigateur.

### 1. Poser le modèle de menace

Un serveur « honnête mais curieux », un stockage qui peut fuiter, un réseau qui peut être écouté : dans tous les cas, le serveur ne doit jamais pouvoir lire le contenu.

### 2. Générer et placer la clé

Clé AES-256 générée par Web Crypto dans le navigateur, encodée en base64url dans le fragment du lien (après le « # »), qui n'est jamais transmis dans la requête HTTP.

### 3. Chiffrer et authentifier

AES-GCM avec un vecteur d'initialisation aléatoire de 96 bits par fichier et un tag de 128 bits : le moindre bit modifié fait échouer le déchiffrement.

### 4. Durcir la page

HTTPS avec HSTS, et une CSP stricte : aucun script tiers ne peut lire le fragment. Referrer-Policy à no-referrer pour que le lien ne fuie nulle part.

### 5. Limiter la conservation

Le serveur ne garde que le chiffré, le vecteur d'initialisation et la taille ; le fichier est supprimé à la première ouverture ou à expiration.

## Compétences mobilisées

| Réseaux et télécoms | Développement | Conception |
|---|---|---|
| AES-256-GCM | Web Crypto | Sécurité invisible |
| Vecteur d'initialisation et tag | JavaScript | Parcours en un lien |
| HTTPS et HSTS | base64url |  |
| Modèle de menace | Node.js |  |
| CSP |  |  |

## Décisions de conception

| Décision | Pourquoi | Option écartée |
|---|---|---|
| **La clé dans le lien** | Pas de mot de passe à inventer ni à transmettre à part : un seul lien suffit, et le serveur ne voit jamais la clé. | Un mot de passe choisi par l'utilisateur, souvent trop faible. |
| **L'outil du navigateur** | Le chiffrement s'appuie sur l'outil intégré aux navigateurs, éprouvé et maintenu, plutôt que sur du code maison. | Une bibliothèque de chiffrement externe. |
| **Usage unique par défaut** | Un fichier sensible n'a pas à rester en ligne : il s'efface dès qu'il a été récupéré. | Une conservation de 7 jours, comme la plupart des services. |
| **Montrer pour rassurer** | Le lien coupé en deux, la barre de déchiffrement : l'interface montre ce qui se passe plutôt que de demander une confiance aveugle. | Un simple message « vos fichiers sont sécurisés ». |

## Ce que j'en retiens

- Les bases du chiffrement authentifié et de la gestion des clés.
- Ce que le navigateur envoie, ou non, au serveur.
- Qu'expliquer la sécurité fait partie de la sécurité.

> Je sais raisonner comme un attaquant pour protéger les données, et rendre cette sécurité simple pour l'utilisateur.

### Prochaines étapes

- **Un regard expert** : Faire relire le schéma par un spécialiste.
- **Une question secrète** : Protéger le lien par une question, en option.
- **Les gros fichiers** : Envoyer les très gros fichiers par morceaux.

## Contenu du dépôt

```
index.html          la page de présentation
assets/demo.js      la démonstration interactive (JavaScript natif, sans bibliothèque)
assets/*.css        les styles
assets/effets.js    les animations de la page (désactivées si « réduire les animations » est actif)
assets/gadgets.js   la palette de commandes (Ctrl K) et le thème jour ou nuit
docs/               les captures de ce README
```

Aucune dépendance, aucun outil de build, aucune ressource externe : la page fonctionne hors ligne. Pour la lancer en local, ouvrez `index.html` dans un navigateur, ou servez le dossier :

```
npx serve .
```

Le chiffrement de la démo utilise Web Crypto, disponible seulement dans un contexte sécurisé (HTTPS ou `localhost`).

## Les autres études

- [Quai](https://github.com/mohjir25/quai)
- [Sentinelle](https://github.com/mohjir25/sentinelle)
- [Racines](https://github.com/mohjir25/racines)
