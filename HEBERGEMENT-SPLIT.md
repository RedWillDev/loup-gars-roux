# Hébergement séparé : Cloudflare Pages + backend Docker

Le déploiement Worker existant reste disponible. Ne basculez le domaine du jeu vers Pages qu'après avoir testé le backend.

## Backend

Sur le serveur qui héberge SWAG :

~~~sh
git clone https://github.com/RedWillDev/loup-gars-roux.git
cd loup-gars-roux
SWAG_NETWORK=swag docker compose -f compose.backend.yaml up -d --build
docker compose -f compose.backend.yaml ps
~~~

Remplacez swag par le nom du réseau Docker réellement utilisé par SWAG (docker network ls). Le port 3000 est uniquement accessible sur ce réseau ; la base SQLite est conservée dans le volume loup-data. Ne pas supprimer le volume lors des mises à jour. Utiliser une seule instance du backend.

L'image est construite et testée par GitHub Actions avant publication sur ghcr.io/redwilldev/loup-gars-roux-backend:latest. Si le package est privé, authentifiez Docker auprès de GHCR ou utilisez la compilation locale ci-dessus. Pour mettre à jour depuis la registry :

~~~sh
docker compose -f compose.backend.yaml pull
docker compose -f compose.backend.yaml up -d --no-build
~~~

## SWAG

Ajoutez une entrée DNS api-loup.redcorp.tech vers le serveur SWAG (ou adaptez votre tunnel). Assurez-vous que SWAG possède un certificat valide pour ce nom. Placez la configuration suivante dans /config/nginx/proxy-confs/api-loup.subdomain.conf :

~~~nginx
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name api-loup.redcorp.tech;
    include /config/nginx/ssl.conf;

    location / {
        include /config/nginx/proxy.conf;
        include /config/nginx/resolver.conf;
        set $upstream_app loup-backend;
        set $upstream_port 3000;
        set $upstream_proto http;
        proxy_pass $upstream_proto://$upstream_app:$upstream_port;
        proxy_cache off;
    }
}
~~~

Redémarrez SWAG et vérifiez https://api-loup.redcorp.tech/health. Pour la limitation par IP, configurez TRUSTED_PROXY_IP avec l'adresse IP Docker exacte de SWAG uniquement si elle est stable ; sinon le backend utilise l'adresse du pair. Ne jamais faire confiance aux en-têtes IP envoyés directement par un client. Si Cloudflare proxifie l'API, configurez également la restauration sécurisée de l'IP client dans SWAG.

## Cloudflare Pages

Créez un nouveau projet Pages lié au même dépôt, branche main, sans remplacer le Worker actuel. Réglages :

- Répertoire racine : racine du dépôt
- Commande de build : node scripts/build-pages.mjs
- Répertoire de sortie : pages-dist
- NODE_VERSION : 24
- VITE_API_ORIGIN : https://api-loup.redcorp.tech

Le frontend utilise cette URL à la compilation. L'API accepte uniquement https://loup.redcorp.tech comme origine navigateur ; les cookies de session fonctionnent entre les deux sous-domaines HTTPS du même domaine. Les prévisualisations pages.dev ne peuvent donc pas jouer sans configuration supplémentaire. Une fois le backend testé, détachez l'ancien domaine du Worker puis ajoutez loup.redcorp.tech au projet Pages. Faites un test de création et de connexion à une partie depuis deux navigateurs.

Les parties et sessions déjà stockées dans D1 ne sont pas migrées vers SQLite automatiquement. Le nouveau serveur démarre avec une base vide. Faites une sauvegarde et une migration séparée si vous devez les conserver.
