<?php
/* This file is part of Jeedom.
 *
 * Jeedom is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Jeedom is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Jeedom. If not, see <http://www.gnu.org/licenses/>.
 */

try {
    require_once dirname(__FILE__) . '/../../../../core/php/core.inc.php';
    require_once __DIR__ . '/../php/volvocars.inc.php';
    include_file('core', 'authentification', 'php');

    if (!isConnect('admin')) {
        throw new Exception(__('401 - Accès non autorisé', __FILE__));
    }

  /* Fonction permettant l'envoi de l'entête 'Content-Type: application/json'
    En V3 : indiquer l'argument 'true' pour contrôler le token d'accès Jeedom
    En V4 : autoriser l'exécution d'une méthode 'action' en GET en indiquant le(s) nom(s) de(s) action(s) dans un tableau en argument
  */
    ajax::init();
    $action = init('action');
    log::add("volvocars","debug","Action AJAX: " . $action);

    if ($action == 'createAccount') {
        try {
            $name = init('name');
            if ($name === 'null' or $name === '') {
                ajax::error(__("Le nom du compte n'est pas défini",__FILE__));
            }
            log::add("volvocars", "debug", sprintf (__('Création du compte %s',__FILE__),$name));
            $account = volvoAccount::create($name);
            ajax::success(json_encode(utils::o2a($account)));
        } catch (Exception $e) {
            ajax::error(displayException($e), $e->getCode());
        }
    }

    if ($action == 'saveAccount') {
        try {
            $data = init('account');
            $data = json_decode($data,true);
            $data['name'] = $data['name'];
            if ($data == ''){
                ajax::error(__("Pas de données pour la sauvegarde du compte",__FILE__));
            }
            $account = volvoAccount::byId($data['id']);
            if (!is_object($account)) {
                $account = new volvoAccount();
            }
            utils::a2o($account, $data);
            $account->save();
            ajax::success(utils::o2a($account));
        } catch (Exception $e) {
            ajax::error($e->getMessage());
        }
    }

    if ($action == 'getAccount') {
        $id = init('id');
        if ($id == '') {
            ajax::error(__("L'id du compte n'est pas défini",__FILE__));
        }
        if ($id == 0) {
            $account=[];
        } else {
            $account = volvoAccount::byId($id);
        }
        if (!is_object($account)) {
            ajax::error(sprintf(__("Le compte %s est introuvable",__FILE__),$id));
        }
        ajax::success(json_encode(utils::o2a($account)));
    }

    if ($action == 'getAccountStatus') {
        $accountId = init('accountId');
        if ($accountId == '') {
            ajax::error(__("L'id du compte n'est pas défini",__FILE__));
        }
        $account = volvoAccount::byId($accountId);
        if (!is_object($account)) {
            ajax::error(sprintf(__("Le compte %s est introuvable",__FILE__),$id));
        }
        ajax::success(json_encode($account->getStatus()));
    }

    if ($action == 'getPosition') {
        $id = init('id');
        if ($id == ''){
            ajax::error(__("l'id du véhicule n'est pas défini",__FILE__));
        }
        if (is_numeric($id)) {
            $car = volvocars::byid($id);
            if (! is_object($car)){
                ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$id));
            }
            ajax::success($car->getPosition());
        }
        if ($id == 'jeedom') {
            $position = array(
                'lat' => config::byKey('info::latitude','core','0'),
                'long' => config::byKey('info::longitude','core','0'),
            );
            ajax::success($position);
        }
    }

    if ($action == 'panelWidget'){
        $id = init('id');
        if ($id == ''){
            ajax::error(__("l'id du véhicule n'est pas défini",__FILE__));
        }
        $car = volvocars::byid($id);
        if (! is_object($car)){
            ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$id));
        }
        $widget = $car->toHtml('panel');
        ajax::success($widget);
    }

    if ($action == 'recreateCmds'){
        $car_id = init('id');
        if ($car_id == '') {
            ajax::error(__("L'id du véhicule n'est pas défini",__FILE__));
        }
        $car = volvocars::byId($car_id);
        if (!is_object($car)){
            ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$car_id));
        }
        $car->createMissingCmds();
        ajax::success();
    }

    if ($action == 'removeAccount') {
        $id = init('id');
        if ($id == '') {
            ajax::error(__("l'id du compte à supprimer n'est pas défini",__FILE__));
        }
        $account = volvoAccount::byId($id);
        if (!is_object($account)) {
            ajax::error(sprintf(__("Le compte %s est introuvable",__FILE__),$id));
        }
        if ($account->remove()) {
            ajax::success();
        }
        ajax::error(sprintf(__("La suppression de compte %s n'a pas fonctionné correctement",__FILE__),$id));
    }

    if ($action == 'getCmdsUse'){
        $return = array();
        foreach (json_decode(init('ids'),true) as $id) {
            $cmd = cmd::byId($id);
            if (is_object($cmd)){
                $return[$id] = array();
                $usages = $cmd->getUsedBy();
                foreach ( $usages as $composant => $usage ) {
                    if (count($usage) == 0) {
                        continue;
                    }
                    $return[$id][$composant] = array();
                    foreach ($usage as $user) {
                        $entry = [];
                        $entry['id'] = $user->getId();
                        if (method_exists($user, 'getHumanName')) {
                            $entry['name'] = $user->getHumanName();
                        } else if (method_exists($user, 'getName')) {
                            $entry['name'] = $user->getName();
                        }
                        $return[$id][$composant][] = $entry;
                    }
                }
            }
        }
        ajax::success(json_encode($return));
    }

    if ($action == 'sortCmds'){
        $car_id = init('id');
        if ($car_id == '') {
            ajax::error(__("L'id du véhicule n'est pas défini",__FILE__));
        }
        $car = volvocars::byId($car_id);
        if (!is_object($car)){
            ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$car_id));
        }
        $car->sortCmds(true);
        ajax::success();
    }

    if ($action == 'synchronizeAccount'){
        $accountId = init('accountId');
        if ($accountId == '') {
            ajax::error(__("l'id du compte à synchroniser n'est pas défini",__FILE__));
        }
        $account = volvoAccount::byId($accountId);
        if (!is_object($account)) {
            ajax::error(sprintf(__("Le compte %s est introuvable",__FILE__),$accountId));
        }
        $account->synchronize();
        ajax::success();
    }

    if ($action == 'getImageUrl'){
        $car_id = init('id');
        if ($car_id == '') {
            ajax::error(__("L'id du véhicule n'est pas défini",__FILE__));
        }
        $car = volvocars::byId($car_id);
        if (!is_object($car)){
            ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$car_id));
        }
        $url = $car->getImageUrl();
        ajax::success($url);
    }

    if ($action == 'saveImage'){
        $car_id = init('id');
        if ($car_id == '') {
            ajax::error(__("L'id du véhicule n'est pas défini",__FILE__));
        }
        $car = volvocars::byId($car_id);
        $vin = $car->getVin();
        if (!is_object($car)){
            ajax::error(sprintf(__("Le véhicule %s est introuvable",__FILE__),$car_id));
        }
        $image = str_replace(' ','+',init('image'));
        $content = explode(',',$image);
        $imageData = base64_decode(array_pop($content));
        $imagePath = __DIR__ . './../../data/' . $vin . '.png';
        file_put_contents($imagePath, $imageData);
        ajax::success($car->getImage());
    }

    if ($action == 'getRedirectUri') {
        ajax::success(volvoAccount::getDefaultRedirectUri());
    }

    if ($action == 'resetOAuthLink') {
        $accountId = init('accountId');

        if ($accountId == '') {
            ajax::error(__("l'id du compte n'est pas défini",__FILE__));
        }
        $account = volvoAccount::byId($accountId);
        if (!is_object($account)) {
            ajax::error(sprintf(__("Le compte %s est introuvable",__FILE__),$accountId));
        }
        ajax::success($account->getAuthorizationUrl());
    }

    throw new Exception(__('Aucune méthode correspondante à', __FILE__) . ' : ' . init('action'));
    /*     * *********Catch exeption*************** */
}
catch (Exception $e) {
    ajax::error(displayException($e), $e->getCode());
}
