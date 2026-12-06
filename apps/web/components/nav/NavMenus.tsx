'use client'

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import { useLayoutEffect, useRef, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { useContent, usePhrase } from '@/components/locale/ContentProvider'
import { Link, usePathname } from '@/i18n/navigation'
import type { NavMenu } from '@/content/navigation'

/**
 * ══════════════════════════════════════════════════════════════════════════════
 * LA BARRE DE MENUS — UN SEUL PANNEAU, QUI SE DÉPLACE
 * ══════════════════════════════════════════════════════════════════════════════
 *
 * ── CE QUI A ÉTÉ REFAIT, ET POURQUOI CE N'ÉTAIT PAS UN RÉGLAGE ──────────────
 *
 * Chaque menu portait SON panneau, monté et démonté par `usePresence`. Le montage
 * conditionnel était la cause d'un défaut qu'aucun ajustement de durée ne corrigeait :
 * passer d'un menu au suivant DÉTRUISAIT le premier panneau et en CONSTRUISAIT un
 * second. Le lecteur voyait donc une disparition suivie d'une apparition — deux gestes
 * là où l'œil en attend un — avec, entre les deux, une image où plus rien n'est ouvert.
 *
 * Relevé sur OKX (référence demandée) : il n'y a qu'UN panneau. Il ne se ferme pas
 * quand on glisse d'un menu à l'autre, il se DÉPLACE et se redimensionne, contenu
 * remplacé sur place. C'est ce qui donne l'impression de fluidité, et c'est structurel :
 * aucun réglage d'animation ne peut produire ce geste à partir de N panneaux
 * indépendants.
 *
 * D'où ce composant, qui tient la barre ENTIÈRE plutôt qu'un menu :
 *
 *   · un état `open` unique — le libellé du menu ouvert, ou `null` ;
 *   · une géométrie mesurée (`left`, `width`) issue du bouton survolé ;
 *   · un panneau unique, toujours dans l'arbre, dont l'ouverture et le déplacement
 *     sont deux transitions DISTINCTES.
 *
 * ── LES DEUX TRANSITIONS NE SE MÉLANGENT PAS ───────────────────────────────
 *
 * `left` et `width` ne s'animent QUE si un panneau était déjà ouvert (`shifting`).
 * Sans ce partage, l'ouverture ferait glisser le panneau depuis la position du
 * précédent — un panneau qui traverse la barre alors qu'on vient d'entrer dedans.
 * L'opacité et le déplacement vertical, eux, ne jouent qu'à l'ouverture et à la
 * fermeture. Relevés sur la référence : 0,3 s en `cubic-bezier(.645,.045,.355,1)`.
 *
 * ── LE PANNEAU RESTE MONTÉ, MASQUÉ PAR `visibility` ────────────────────────
 *
 * `opacity: 0` seul laisserait ses liens cliquables et tabulables au-dessus de la
 * page. `visibility: hidden` les retire des deux, et — contrairement à `display:
 * none` — se laisse animer : la transition de sortie se joue en entier, puis la
 * visibilité bascule au bout du délai. C'est ce que fait la référence.
 */

/*
 * ── LES DEUX TEMPORISATIONS SONT PASSÉES AU COMPOSANT ────────────────────────
 *
 * Elles vivaient ici en constantes : ouverture immédiate au survol, fermeture
 * différée de 140 ms. La seconde n'était pas décorative — entre un bouton et le
 * panneau qu'il ouvre il y a quelques pixels de vide, et sans délai le curseur qui
 * les traverse referme le menu sous le doigt. C'est le défaut le plus courant des
 * menus au survol, et le plus irritant.
 *
 * `NavigationMenu` les prend en `delayDuration` et `skipDelayDuration`, avec les
 * mêmes valeurs. Voir le rendu plus bas.
 */

/**
 * ══════════════════════════════════════════════════════════════════════════════
 * LE PANNEAU EST UNE COLONNE UNIQUE, ET SA LARGEUR NE DÉPEND PLUS DU MENU
 * ══════════════════════════════════════════════════════════════════════════════
 *
 * ── CE QUE CELA REMPLACE ────────────────────────────────────────────────────
 *
 * Les sections étaient posées CÔTE À CÔTE, une colonne chacune, et la largeur du
 * panneau se calculait sur leur nombre : 276 px pour « Actualités » qui n'en a
 * qu'une, 832 px pour « Données » qui en a trois. Le panneau changeait donc de
 * taille en même temps que de place, d'un menu à l'autre.
 *
 * ── POURQUOI UNE SEULE COLONNE (demande explicite, réf. CoinGecko) ──────────
 *
 * C'est la forme de la référence, et elle a une propriété que la grille n'avait
 * pas : l'œil descend UNE liste. Sur trois colonnes, il faut choisir une colonne
 * avant de lire, c'est-à-dire décider où chercher avant de savoir ce qu'il y a —
 * et les titres de section, qui devraient guider ce choix, sont justement ce
 * qu'on lit en dernier.
 *
 * Empilée, la même quinzaine d'entrées se parcourt d'un seul mouvement, et les
 * titres redeviennent ce qu'ils sont : des repères DANS la descente, pas des
 * en-têtes de colonnes à arbitrer.
 *
 * ⚠️ LA LARGEUR EST DÉSORMAIS CONSTANTE, et c'est ce qui rend le déplacement du
 * panneau lisible : il glisse d'un bouton à l'autre sans changer de taille. La
 * valeur loge le plus long libellé du site — « Nouvelles cryptomonnaies »,
 * environ 200 px à cette graisse — plus l'icône et les marges.
 */
const PANEL_WIDTH = 268
const PANEL_PADDING = 8

/* ⚠️ UNE CONSTANTE, ET PLUS UNE FONCTION DE `menu`. `panelWidthFor(menu)` calculait
   la largeur sur le nombre de sections ; celui-ci ne compte plus, puisqu'elles sont
   empilées. Garder la fonction pour ignorer son argument aurait laissé croire que la
   largeur dépend encore du menu. */
const PANEL_TOTAL_WIDTH = PANEL_WIDTH + PANEL_PADDING * 2

export function NavMenus({ menus }: { menus: NavMenu[] }) {
  const t = usePhrase()

  /*
   * ── LE PANNEAU NE SURVIT PAS À LA NAVIGATION QU'IL A PROVOQUÉE ────────────
   *
   * Radix referme au clic sur un `NavigationMenuLink`, mais pas sur une navigation
   * déclenchée autrement — un raccourci, un retour arrière. L'ajustement se fait
   * PENDANT le rendu et non dans un effet : un effet peindrait d'abord le panneau
   * ouvert par-dessus la page d'arrivée, puis le corrigerait à l'image suivante.
   * React interrompt au contraire ce rendu-ci et le relance sans rien peindre entre
   * les deux.
   */
  const pathname = usePathname()
  const [value, setValue] = useState('')
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    if (value !== '') setValue('')
  }

  /*
   * ══════════════════════════════════════════════════════════════════════════════
   * « GLISSER » ET « APPARAÎTRE » SONT DEUX GESTES, ET UN SEUL DRAPEAU LES SÉPARE
   * ══════════════════════════════════════════════════════════════════════════════
   *
   * Relevé sur wrangle.ai le 2026-09-07, à l'image près (échantillonnage `rAF` du
   * style en ligne de leur panneau) :
   *
   *   · OUVERTURE depuis rien — `opacity 0→1`, `translateY(-8px)→0`,
   *     `scaleX(0.96)→1`, `scaleY(0.94)→1`.
   *   · PASSAGE d'un menu à l'autre — l'opacité reste à 1.000 D'UN BOUT À L'AUTRE et
   *     `transform` reste à `none`. Seuls `left`, `width` et `height` interpolent.
   *
   * Autrement dit : leur panneau ne se ferme JAMAIS pour se rouvrir ailleurs, il se
   * DÉFORME. C'est ce qui donne la fluidité, et c'est ce qui manquait ici — `left` et
   * `height` changeaient sans transition, donc le panneau se téléportait d'un bouton
   * au suivant.
   *
   * ⚠️ LES DEUX GESTES NE DOIVENT PAS SE CUMULER. Une transition permanente sur
   * `left` ferait glisser le panneau depuis la position du menu précédent au moment
   * même où il apparaît — il traverserait la barre alors qu'on vient d'entrer dedans.
   * D'où ce drapeau, vrai uniquement quand un panneau était DÉJÀ ouvert.
   */
  const [shifting, setShifting] = useState(false)

  const changeValue = (next: string) => {
    setShifting(value !== '' && next !== '')
    setValue(next)
  }

  /*
   * ── LE PANNEAU SE CENTRE SOUS SON PROPRE BOUTON ─────────────────────────────
   *
   * Il était centré sur la BARRE entière (`left-1/2` dans `NavigationMenuViewport`).
   * Conséquence relevée à l'écran : « Actualités », quatrième bouton de la rangée,
   * ouvrait son panneau sous « Parcourir » — à deux cents pixels de ce qu'on venait
   * de survoler. Le lien entre le bouton et ce qu'il ouvre disparaissait.
   *
   * On publie donc le centre du bouton OUVERT, en pixels et relatif à la barre, dans
   * `--nav-viewport-center` ; le viewport s'y accroche (`left: var(...)`, avec 50 %
   * pour seul repli). Le bouton est retrouvé par son `data-state="open"` plutôt que
   * par une collection de `ref` : Radix le pose déjà, et c'est la seule source qui
   * dise lequel est ouvert au moment où l'on mesure.
   *
   * ⚠️ LA VALEUR EST BORNÉE À LA FENÊTRE. Un panneau de trois colonnes fait 832 px :
   * centré sous un bouton proche d'un bord, il sortirait de l'écran. Les bornes
   * laissent une gouttière de 16 px de chaque côté — le panneau glisse alors le long
   * du bord au lieu de déborder.
   */
  const rootRef = useRef<HTMLDivElement>(null)
  /*
   * Les deux valeurs voyagent ENSEMBLE, dans un seul état. Séparées, le calcul de
   * l'une puis de l'autre produirait deux rendus, et le premier peindrait un panneau
   * déjà déplacé mais grandissant encore depuis l'ancienne origine.
   */
  const [geom, setGeom] = useState<{ left: number; originX: number } | null>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || value === '') return

    const trigger = root.querySelector<HTMLElement>(
      '[data-slot="navigation-menu-trigger"][data-state="open"]',
    )
    const menu = menus.find((entry) => entry.label === value)
    if (!trigger || !menu) return

    const rootLeft = root.getBoundingClientRect().left
    const triggerRect = trigger.getBoundingClientRect()
    const GUTTER = 16

    /*
     * ══════════════════════════════════════════════════════════════════════
     * LE PANNEAU S'ALIGNE SUR LA PREMIÈRE LETTRE, PLUS SUR LE CENTRE
     * ══════════════════════════════════════════════════════════════════════
     *
     * Il se centrait sur le bouton : `triggerRect.left + width / 2`. Un panneau de
     * 640 px centré sur un intitulé de 90 px déborde alors de 275 px de chaque côté,
     * et le lien de gauche du panneau se retrouve à gauche du mot qui l'a ouvert.
     *
     * Rien ne relie plus visuellement le menu à son déclencheur : on a cliqué sur
     * « Outils » et le panneau commence sous « Crypto ». L'œil doit refaire le lien à
     * chaque ouverture.
     *
     * Aligné sur le BORD GAUCHE du bouton, le premier lien du panneau tombe sous la
     * première lettre de l'intitulé. Le lien est immédiat et ne demande aucun effort.
     *
     * ⚠️ LE PANNEAU EST BORNÉ À LA FENÊTRE, ET C'EST LE CAS DU DERNIER MENU.
     * « Plus loin » est le sixième intitulé : aligné à gauche, son panneau de 640 px
     * sortirait de l'écran par la droite sur une fenêtre de 1 280 px. Le maximum le
     * ramène alors contre le bord — il perd son alignement exact, ce qui est le
     * moindre mal comparé à un panneau qu'on ne peut pas lire.
     */
    const desired = triggerRect.left - rootLeft
    const min = GUTTER - rootLeft
    const max = window.innerWidth - GUTTER - PANEL_TOTAL_WIDTH - rootLeft

    const left = max < min ? min : Math.min(Math.max(desired, min), max)

    /*
     * ── L'ORIGINE DE L'AGRANDISSEMENT EST LE MILIEU DE L'INTITULÉ ───────────
     *
     * Relevé chez la référence : `transform-origin: 48.5px 0px` sur un bouton de
     * 97 px de large — exactement sa moitié. Le panneau ne grandit donc pas depuis
     * son coin, il s'ouvre SOUS LE MOT qu'on vient de survoler.
     *
     * La soustraction de `left` est ce qui rend la valeur juste quand le panneau a
     * été ramené contre un bord : `transform-origin` se compte depuis le coin du
     * panneau, et le bouton n'est alors plus au-dessus de ce coin.
     */
    setGeom({
      left,
      originX: triggerRect.left - rootLeft + triggerRect.width / 2 - left,
    })
  }, [value, menus])

  return (
    /*
      ══════════════════════════════════════════════════════════════════════════
      LA BARRE EST UN `NavigationMenu`, ET SON PANNEAU EST UN « VIEWPORT »
      ══════════════════════════════════════════════════════════════════════════

      ── CE QUE CE FICHIER FAISAIT À LA MAIN ────────────────────────────────────

      Cent cinquante lignes de mesure : la position et la largeur du panneau relevées
      sur le bouton survolé, bornées à la fenêtre, réécrites au redimensionnement par
      un `useLayoutEffect`, plus deux temporisations d'ouverture et de fermeture, un
      écouteur de clic extérieur et un écouteur d'Échap.

      Toutes servaient UNE intention, relevée sur la référence et qui reste la bonne :
      il n'y a qu'UN panneau, et il se DÉPLACE d'un menu à l'autre au lieu de
      disparaître puis de réapparaître. Radix appelle cela un VIEWPORT, et c'est
      exactement le même geste — il publie la position et la taille du menu courant
      dans `--radix-navigation-menu-viewport-width` / `-height`, et le conteneur les
      anime.

      ── CE QU'IL APPORTE QUE LA VERSION MESURÉE N'AVAIT PAS ────────────────────

        · LE CLAVIER COMPLET. Les flèches gauche/droite passent d'un menu à l'autre,
          bas entre dans le panneau, Échap sort. La version maison ouvrait au focus et
          laissait la tabulation traverser le panneau dans l'ordre du DOM.
        · `aria-controls` ET `aria-expanded` RELIÉS, avec un panneau annoncé comme
          la région du menu qui l'ouvre.
        · LA FERMETURE AU CLIC SUR UN LIEN, sans que chaque entrée ait à la câbler.

      ── CE QUI EST CONSERVÉ DE L'ANCIEN RÉGLAGE ────────────────────────────────

      `delayDuration={0}` : l'ouverture au survol est immédiate, comme la référence.
      `skipDelayDuration` couvre les quelques pixels de vide entre un bouton et son
      panneau — c'est ce que faisait `CLOSE_DELAY_MS`, et c'est le défaut le plus
      irritant des menus au survol quand il manque.

      La LARGEUR reste dictée par le nombre de sections (voir `panelWidthFor`) : elle
      est posée sur le contenu, et le viewport s'y ajuste au lieu d'être mesuré.
    */
    <NavigationMenu
      value={value}
      onValueChange={changeValue}
      delayDuration={0}
      skipDelayDuration={140}
      /* Lu par `NavigationMenuViewport` : c'est lui qui porte les transitions, et
         elles ne s'activent que sur un passage d'un menu à l'autre. Voir `shifting`. */
      data-shifting={shifting ? 'true' : 'false'}
      /*
        ⚠️ LA LARGEUR EST IMPOSÉE AU VIEWPORT, ET NON MESURÉE SUR LE CONTENU.

        Radix publie `--radix-navigation-menu-viewport-width` en mesurant le panneau
        actif, et le viewport de shadcn/ui s'y accroche. La mesure est prise sur un
        contenu rendu HORS ÉCRAN, avant que le style en ligne posé plus bas n'ait le
        moindre effet observable : relevé au navigateur, les quatre menus héritaient
        tous de 832 px — la largeur du premier mesuré — et « Actualités », qui ne
        porte qu'une section, s'ouvrait sur deux colonnes de vide.

        On écrase donc la variable depuis la racine, à partir du menu OUVERT. La
        largeur redevient une fonction du nombre de sections (voir `panelWidthFor`),
        et le viewport l'anime comme n'importe quel changement de taille — ce qui
        rend au panneau son redimensionnement en même temps que son déplacement.
      */
      ref={rootRef}
      style={
        {
          '--radix-navigation-menu-viewport-width': `${PANEL_TOTAL_WIDTH}px`,
          /* Voir la note plus haut : le bord gauche du bouton ouvert, en pixels
             relatifs à la barre. `50%` tant qu'aucun menu n'a été ouvert. */
          '--nav-viewport-center': geom === null ? '50%' : `${geom.left}px`,
          /* Le milieu de l'intitulé, compté depuis le coin du panneau. `0px` de repli :
             c'est l'`origin-top-left` d'avant, donc aucun saut si la mesure manque. */
          '--nav-origin-x': geom === null ? '0px' : `${geom.originX}px`,
        } as React.CSSProperties
      }
      className="hidden shrink-0 xl:flex"
    >
      <NavigationMenuList className="gap-0.5">
        {menus.map((menu) =>
          /*
           * ── UN MENU SANS PANNEAU EST UN LIEN ─────────────────────────────
           *
           * Un `<Link>` et non un déclencheur : le clic milieu, l'ouverture dans un
           * onglet, l'aperçu de la destination au survol et le pré-chargement de Next
           * viennent alors gratuitement. Et aucun `aria-haspopup` — l'annoncer sur un
           * élément qui n'ouvre rien ferait attendre à un lecteur d'écran un panneau
           * qui ne viendra jamais.
           */
          menu.href && menu.sections.length === 0 ? (
            <NavigationMenuItem key={menu.label}>
              {/* ── 13 PX ET GRAISSE NORMALE, MESURÉS CHEZ COINGECKO ──────────────

                Nos liens faisaient 14 px en demi-gras (600). Les leurs font 13 px en
                graisse normale (400), relevé le 2026-09-02.

                L'écart paraît minime écrit ainsi ; à l'écran il change le POIDS de la
                barre. Six intitulés en demi-gras se disputent l'attention avec le
                logotype et le contenu de la page. En graisse normale, ils redeviennent
                ce qu'une barre de navigation doit être : disponible sans être
                insistante. C'est la même logique que les intitulés de section des
                pages de graphiques, corrigés pour la même raison. */}
            {/* ── LA GRAISSE REPASSE À 600, PAR DEMANDE EXPLICITE ────────────────

                La note ci-dessus explique pourquoi elle était retombée à 400 : c'est
                la mesure de CoinGecko, et six intitulés en demi-gras se disputent
                l'attention avec le logotype. L'argument tient toujours ; il est
                simplement arbitré autrement — la demande est de rendre ces titres
                LISIBLES en premier, pas discrets.

                La TAILLE ne bouge pas. C'est elle qui porte la densité de la barre
                (13 px, hauteur 56, logo 24) ; seule la graisse change, ce qui laisse
                intact l'alignement des menus sur la première lettre de leur
                intitulé, vérifié à zéro pixel d'écart. */}
            {/* ── `pt-[9px] pb-[7px]` ET NON `py-2` — UN PIXEL, ET IL SE VOIT ────

                Signalé à l'œil : la rangée de menus flotte au-dessus du reste de la
                barre. Les BOÎTES, elles, sont parfaitement centrées — toutes à 0,00 px
                du milieu, hauteur 36, haut à 10. Ce n'est donc pas un défaut de
                disposition, c'est la position du GLYPHE dans sa boîte.

                Relevé sur les pixels réellement peints, rendu à 3,2× le 2026-09-05,
                en comparant les blocs de hauteur d'x — le seul repère optique valable
                entre deux corps différents :

                  menus, 13 px       bloc d'x 77→99    centre 88,50   axe −1,09
                  « S'inscrire », 14 bloc d'x 79→103   centre 91,50   axe +1,91

                Trois pixels appareil d'écart, soit 0,94 px CSS : la rangée de menus
                est bien plus haute que ses voisines, et d'un pixel.

                ⚠️ LA HAUTEUR DE LIGNE N'Y CHANGE RIEN, et je l'ai vérifié plutôt que
                supposé : forcée à 20 px comme celle des boutons, l'encre ne bouge PAS
                d'un pixel. C'est normal — la boîte de ligne est centrée dans la boîte
                de contenu, et la boîte de glyphes est centrée dans la boîte de ligne,
                donc le centre du glyphe ne dépend pas de l'interligne. Seul le corps
                de la fonte le décide, et il diffère entre 13 et 14 px.

                Reste à déplacer la BOÎTE DE CONTENU. `h-9` fixe la hauteur à 36 px, le
                rembourrage la répartit : 9 en haut et 7 en bas descendent le contenu —
                texte ET chevron ensemble — d'un pixel, sans toucher à la boîte du
                bouton, donc sans décaler son fond de survol ni son anneau de focus.

                Un ENTIER, et pas 0,94 : à la densité 1, où est la majorité, un pixel
                tombe juste et une fraction s'arrondirait au hasard. À 3,2× il dépasse
                d'un pixel appareil, soit 0,31 px CSS — trois fois moins que l'écart
                qu'il corrige. */}
            <NavigationMenuLink asChild className="px-2 pt-[9px] pb-[7px] text-[13px] font-semibold leading-[1.425] text-ink-muted hover:text-ink">
                <Link href={menu.href} prefetch={false}>{t(menu.label)}</Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          ) : (
            <NavigationMenuItem key={menu.label} value={menu.label}>
              {/* Même graisse que le lien sans panneau, ci-dessus — voir sa note.
                  Les deux formes vivent sur la MÊME rangée : les départager
                  reviendrait à signaler par le poids du texte lequel ouvre un
                  panneau, ce qui n'est pas une information de graisse. */}
              {/* Même rembourrage dissymétrique que le lien sans panneau ci-dessus —
                  voir sa note pour la mesure. Les deux formes vivent sur la MÊME
                  rangée : en corriger une seule remplacerait un défaut d'alignement
                  par un autre, à l'intérieur de la rangée cette fois. */}
              <NavigationMenuTrigger className="bg-transparent px-2 pt-[9px] pb-[7px] text-[13px] font-semibold leading-[1.425] text-ink-muted hover:bg-transparent hover:text-ink focus:bg-transparent data-[state=open]:bg-transparent data-[state=open]:text-ink">
                {t(menu.label)}
              </NavigationMenuTrigger>

              {/* La largeur du PANNEAU vient du viewport (voir la note à la racine) ;
                  celle du contenu suit, pour que les colonnes remplissent le cadre. */}
              {/*
                ⚠️ LA LARGEUR EST EN PIXELS, ET NE DOIT JAMAIS ÊTRE RELATIVE.

                Une version de ce fichier écrivait `w-full` ici, en pensant que le
                contenu remplirait le viewport. Elle produisait une BOUCLE observable
                à l'œil : le viewport se dimensionne sur le contenu, le contenu se
                dimensionnait sur le viewport, et le panneau rétrécissait à chaque
                image jusqu'à disparaître sous le curseur.

                La largeur vient donc de `panelWidthFor`, en pixels, indépendante du
                conteneur. La variable posée sur la racine (voir plus haut) donne la
                MÊME valeur au viewport : les deux s'accordent sans se mesurer l'un
                l'autre.
              */}
              <NavigationMenuContent
                style={{ width: PANEL_TOTAL_WIDTH }}
                className="p-2"
              >
                <MenuColumns menu={menu} />
              </NavigationMenuContent>
            </NavigationMenuItem>
          ),
        )}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

/**
 * Les sections du menu, EMPILÉES en une colonne unique.
 *
 * ── C'EST LA FORME DE COINGECKO, ET ELLE REMPLACE LA GRILLE ─────────────────
 *
 * Les sections étaient posées côte à côte, une colonne chacune. L'argument
 * d'alors — « en colonnes, le menu tient sur quatre lignes au lieu de dix » —
 * était vrai et visait la mauvaise grandeur : ce qui coûte dans un menu n'est pas
 * sa hauteur, c'est le nombre de décisions avant de lire. Sur trois colonnes il
 * faut choisir une colonne d'abord ; empilé, on descend.
 *
 * ── LE TITRE DE SECTION CHANGE DE RÔLE AVEC LA COLONNE ──────────────────────
 *
 * Il portait un filet SOUS lui, qui donnait aux trois colonnes un bord commun.
 * Cette raison tombe avec les colonnes. Le filet passe donc AU-DESSUS du titre,
 * où il fait ce que fait la référence : séparer deux groupes dans une même
 * descente. La première section n'en porte pas — un trait en haut du panneau ne
 * sépare rien de ce qui le précède.
 */
function MenuColumns({ menu }: { menu: NavMenu }) {
  const fr = useContent()
  const t = usePhrase()

  return (
    <div className="flex flex-col">
      {menu.sections.map((section, index) => (
        <div key={section.label ?? index} className="min-w-0">
          {section.label ? (
            /* `--v2-text-2xs` (12px) et non `text-micro` (11px) : le titre de colonne
               d'un méga-dropdown CoinGecko mesure 12px sur les six combinaisons
               largeur/thème relevées — voir DESIGN_SYSTEM.md §11. C'est le même jeton
               que celui créé pour `.gecko-up`/`.gecko-down`, ici confirmé par une
               troisième famille de nœuds. */
            <p
              className={`px-3 pb-1.5 text-[length:var(--v2-text-2xs)] font-semibold text-ink-muted/70 ${
                /* Filet et respiration au-dessus, SAUF pour la première : voir
                   l'en-tête. `mt-1.5` sans filet garde le premier titre à la même
                   distance du bord du panneau que les suivants de leur trait. */
                index === 0 ? 'pt-1.5' : 'mt-1.5 border-t border-border-subtle pt-3'
              }`}
            >
              {t(section.label)}
            </p>
          ) : null}

          <ul>
            {section.items.map((item) => {
              const Icon = item.icon

              return (
                <li key={`${section.label ?? ''}-${item.label}`}>
                  {item.ready && item.href ? (
                    <Link
                      href={item.href}
                      prefetch={false}
                      /*
                       * LA DESCRIPTION PASSE EN INFOBULLE NATIVE.
                       *
                       * Elle occupait une seconde ligne sous chaque libellé. Deux
                       * conséquences, visibles sur le menu « Données » : les entrées
                       * d'une colonne ne tombaient plus en face de celles d'à côté —
                       * la hauteur d'une entrée dépendait de la longueur de sa
                       * phrase — et le panneau faisait deux fois la hauteur de la
                       * référence pour le même nombre de destinations.
                       *
                       * `title` la rend sans rien coûter à la mise en page : elle
                       * reste disponible pour qui hésite, et n'encombre plus celui
                       * qui sait déjà où il va.
                       */
                      title={t(item.description)}
                      className="group flex items-center gap-2.5 rounded-control px-3 py-2 transition-colors duration-150 hover:bg-surface-muted"
                    >
                      <Icon
                        className="h-4 w-4 shrink-0 text-ink-muted transition-colors duration-150 group-hover:text-brand"
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-medium text-ink">{t(item.label)}</span>
                    </Link>
                  ) : (
                    /* Entrée non construite : un <span> et non un lien désactivé, pour
                       qu'aucun clic ni aucune tabulation ne mène nulle part. */
                    <span
                      title={t(item.description)}
                      className="flex cursor-default items-center gap-2.5 rounded-control px-3 py-2 opacity-55"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      <span className="truncate text-sm font-medium text-ink">{t(item.label)}</span>
                      <Badge
                        variant="secondary"
                        className="ml-auto shrink-0 rounded-full px-2 py-0 text-micro font-medium"
                      >
                        {fr.nav.soonShort}
                      </Badge>
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
