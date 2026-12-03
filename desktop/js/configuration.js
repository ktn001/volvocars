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

"use strict"

document.getElementById('div_plugin_configuration').addEventListener('click', function(event) {
  let _target = null

  if (_target = event.target.closest('.bt_copy')) {
    if (jeeFrontEnd.modifyWithoutSave) {
      jeedomUtils.showAlert({message: "{{Vous devez d'abord sauvegarder la configuration}}", level: 'danger'})
      return
    }
    let input = _target.closest('.input-group').querySelector(".configKey[data-l1key=redirectUri]")
    input.select()
    input.setSelectionRange(0,99999)
    document.execCommand('copy')
    jeedomUtils.showAlert({message: "{{URI de redirection copiée}}", level: 'success'})
  }

  if (_target = event.target.closest('.bt_get-redirect-uri')) {
    domUtils.ajax({
      url: "plugins/volvocars/core/ajax/volvocars.ajax.php",
      data: {
        action: "getRedirectUri"
      },
      error: function(error) {
            jeedomUtils.showAlert({ message: error.result, level: 'danger'})
      },
      success: function(data) {
        if (data.state != 'ok') {
          jeedomUtils.showAlert({ message: data.result, level: 'danger' })
          return
        }
        _target.closest('.input-group').querySelector(".configKey[data-l1key=redirectUri]").jeeValue(data.result)
      }
    })
  }
})
