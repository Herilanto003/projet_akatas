# Tableaux de Bord - Documentation

## Vue d'ensemble

Ce projet inclut des tableaux de bord modernes et animés pour trois types d'utilisateurs :
- **Administrateur** : Vue d'ensemble complète de la plateforme
- **Patient** : Statistiques personnelles et activités
- **Praticien** : Statistiques professionnelles et gestion des patients

## Fonctionnalités

### 🎨 Design Moderne
- Interface utilisateur moderne avec Tailwind CSS
- Animations fluides avec Framer Motion
- Graphiques interactifs et animés
- Mode sombre/clair
- Design responsive

### 📊 Statistiques en Temps Réel
- Données réelles de la base de données
- Graphiques en barres animés
- Graphiques en secteurs (pie charts)
- Graphiques linéaires pour les tendances
- Cartes de statistiques avec icônes

### 🔧 Composants Techniques

#### Composants de Graphiques (`AnimatedChart.jsx`)
- `AnimatedBar` : Barres animées pour les histogrammes
- `AnimatedPieChart` : Graphiques en secteurs animés
- `AnimatedLineChart` : Graphiques linéaires pour les tendances
- `StatCard` : Cartes de statistiques avec animations

#### Composants Communs
- `LoadingSpinner` : Indicateur de chargement animé
- `ErrorDisplay` : Affichage d'erreurs avec bouton de retry

#### Service API (`dashboardService.js`)
- Gestion centralisée des appels API
- Intercepteurs pour l'authentification
- Gestion automatique des erreurs

## Tableaux de Bord par Rôle

### 👨‍💼 Administrateur
**Endpoint** : `/api/dashboard/admin`

**Statistiques affichées** :
- Total utilisateurs, patients, praticiens
- Rendez-vous et commandes
- Revenus totaux
- Top 5 produits les plus vendus
- Répartition des utilisateurs par rôle
- Tendances des 7 derniers jours

**Graphiques** :
- Rendez-vous par statut (barres)
- Commandes par statut (barres)
- Répartition des utilisateurs (secteurs)
- Tendances temporelles (lignes)

### 👤 Patient
**Endpoint** : `/api/dashboard/patient`

**Statistiques affichées** :
- Rendez-vous personnels
- Commandes et montant dépensé
- Messages non lus
- Prochain rendez-vous
- Historique des 7 derniers jours

**Graphiques** :
- Rendez-vous par statut (barres)
- Commandes par statut (barres)
- Activité temporelle (lignes)

**Actions rapides** :
- Prendre un rendez-vous
- Accéder à la boutique
- Ouvrir les messages

### 👨‍⚕️ Praticien
**Endpoint** : `/api/dashboard/practicien`

**Statistiques affichées** :
- Rendez-vous et patients uniques
- Messages non lus et file d'attente
- Rendez-vous d'aujourd'hui
- Activité par jour de la semaine
- Statistiques de performance

**Graphiques** :
- Rendez-vous par statut (barres)
- Activité par jour de la semaine (barres)
- Tendances temporelles (lignes)

**Actions rapides** :
- Gérer les patients
- Gérer la file d'attente
- Ouvrir les messages

## Installation et Utilisation

### Prérequis
- Node.js et npm
- Base de données MySQL avec Prisma
- Backend API fonctionnel

### Installation
```bash
# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

### Configuration API
Le service `dashboardService.js` est configuré pour pointer vers `http://localhost:3001/api`. 
Modifiez l'URL dans le fichier si nécessaire.

## Structure des Données

### Réponse API Standard
```json
{
  "success": true,
  "data": {
    "general": { /* statistiques générales */ },
    "rdvParStatut": [ /* données pour graphiques */ ],
    "commandesParStatut": [ /* données pour graphiques */ ],
    "utilisateursParRole": [ /* données pour graphiques */ ],
    "rdvRecents": [ /* données récentes */ ],
    "commandesRecentes": [ /* données récentes */ ]
  }
}
```

## Personnalisation

### Couleurs et Thèmes
Les couleurs sont définies dans les composants avec des classes Tailwind CSS :
- Bleu : `bg-blue-500`
- Vert : `bg-green-500`
- Rouge : `bg-red-500`
- Jaune : `bg-yellow-500`
- Violet : `bg-purple-500`

### Animations
Les animations sont configurées avec Framer Motion :
- Délais échelonnés pour les éléments
- Transitions fluides
- Effets de survol
- Animations de chargement

## Maintenance

### Ajout de Nouvelles Statistiques
1. Modifier le contrôleur backend (`dashboard.controller.js`)
2. Ajouter les données dans la réponse API
3. Mettre à jour le composant de dashboard correspondant
4. Ajouter les graphiques si nécessaire

### Débogage
- Vérifier les logs de la console pour les erreurs API
- Utiliser les outils de développement React
- Vérifier la connectivité avec la base de données

## Support

Pour toute question ou problème :
1. Vérifier les logs d'erreur
2. Consulter la documentation des composants
3. Tester les endpoints API directement
4. Vérifier la configuration de la base de données
