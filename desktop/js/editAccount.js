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

if (typeof editAccount === "undefined") {
  var editAccount = {
    modal : null,
    unsavedChanges : false,

    init: function(accountId) {
      editAccount.modal = document.getElementById(volvocarsFrontEnd.mdId_editAccount)

      editAccount.modal.addEventListener('click', function(event) {
        let _target = null

        if (_target = event.target.closest('#bt_resetOAuthLink')) {
          editAccount.resetOAuthLink()
          return
        }

        if (_target = event.target.closest('#bt_refreshStatus')) {
          editAccount.getStatus(accountId)
          return
        }
      })

      editAccount.modal.addEventListener('change', function(event) {
        editAccount.unsavedChanges = true
      })

      editAccount.modal.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
          event.preventDefault()
          jeeDialog.get(editAccount.modal).close()
        }
      })

      if (accountId) {
        editAccount.load(accountId)
      } else {
        editAccount.getStatus()
      }
    },

    load(accountId) {
      if (accountId) {
        domUtils.ajax({
          url : volvocarsFrontEnd.ajaxUrl,
          data : {
            action: "getAccount",
            id: accountId
          },
          error: function(error) {
            jeedomUtils.showAlert({ message: error.result, level: 'danger'})
          },
          success: function(data) {
            if (data.state != 'ok') {
              jeedomUtils.showAlert({ message: data.result, level: 'danger' })
              return
            }
            let account = json_decode(data.result)
            editAccount.modal.setJeeValues(account,'.accountAttr')
            editAccount.unsavedChanges = false
            editAccount.getStatus()
          }
        })
      }
    },

    resetOAuthLink : function() {
      let accountId = editAccount.modal.querySelector('.accountAttr[data-l1key=id]').jeeValue()
      if (editAccount.unsavedChanges) {
        alert("{{Il y a des modification non sauvegardées, veuillez d'abord sauvegarder.}}")
        return
      }
      let texte = '{{Veuillez utiliser vos identifiants VolvoId dans la fenêtre qui va s\'ouvrir pour approuver le lien entre Volvocars et votre Jeedom.}}'
      texte += '<br>{{Sélectionnez la case}}<b> "{{Se souvenir de moi}}"</b> {{pour que le lien avec Jeedom soit permanent.}}'
      texte += '<br/>'
      texte += "{{N'oubliez pas de sélectionner <b>se souvenir de moi}}"
      texte += '<br/>'
      texte += '{{Êtes-vous sur de vouloir continuer? vous ne devriez faire cela que si le statut est NOK}}'
      let color
      if (document.body.getAttribute('data-theme') == 'core2019_Dark') {
        color = 'rgb(55,55,55)'
      }
      jeeDialog.confirm({
        message: texte,
        className: 'confirmOAuth',
        callback: function(result) {
          if (result) {
            domUtils.ajax({
              url : volvocarsFrontEnd.ajaxUrl,
              data : {
                action: "resetOAuthLink",
                accountId: accountId,
              },
              error: function(error) {
                jeedomUtils.showAlert({ message: error.result, level: 'danger'})
                resolve(false)
              },
              success: function(data) {
                if (data.state != 'ok') {
                  jeedomUtils.showAlert({ message: data.result, level: 'danger'})
                  return
                }
                if (!isset(data.result)) {
                  jeedomUtils.showAlert({ message: "{{URL d'authentification non définie}}", level: 'danger'});
                  return
                }
                window.open(data.result).focus()
              },
            })
          }
        }
      })
      let dialogBox = document.querySelector('.jeeDialogConfirm')
      if (dialogBox && color) {
        dialogBox.style.backgroundColor = color
      }
    },

    getStatus: function() {
      let accountId = editAccount.modal.querySelector('.accountAttr[data-l1key=id]').jeeValue()
      if (!accountId) {
        let status = {
          state: false,
          advice: "{{Veuillez donner un nom à l'account et le sauvegarder}}",
          tip: "{{Vous pourrez ensuite le lier à votre VolovoID}}"
        }
          editAccount.printStatus(status)
      } else {
        domUtils.ajax({
          url : volvocarsFrontEnd.ajaxUrl,
          data : {
            action: "getAccountStatus",
            accountId: accountId,
          },
          error: function(error) {
            jeedomUtils.showAlert({ message: error.result, level: 'danger'})
          },
          success: function(data) {
            if (data.state != 'ok') {
              jeedomUtils.showAlert({ message: data.result, level: 'danger'})
              return
            }
            if (!isset(data.result)) {
              jeedomUtils.showAlert({ message: '{{Aucun statut retourné}}' , level: 'danger'})
              return
            }
            let result = json_decode(data.result)
            editAccount.printStatus(result)
          }
        })
      }
    },

    printStatus: function(status) {
      let statusEl = editAccount.modal.querySelector('#AccountStatus')
      if (status.state) {
        statusEl.textContent = 'OK'
        statusEl.removeClass('label-danger')
        statusEl.addClass('label-success')
      } else {
        statusEl.textContent = 'NOK'
        statusEl.addClass('label-danger')
        statusEl.removeClass('label-success')
      }

      let adviceEl = editAccount.modal.querySelector('#AccountAdvice')
      if (status.advice) {
        adviceEl.textContent = status.advice
        adviceEl.seen()
      } else {
        adviceEl.unseen()
      }

      let tipEl = editAccount.modal.querySelector('#AccountTip')
      if (status.tip) {
        tipEl.setAttribute("title",status.tip)
        jeedomUtils.initTooltips()
        tipEl.seen()
      } else {
        tipEl.unseen()
      }
    },

    delete: async function() {
      let accountId = editAccount.modal.querySelector('.accountAttr[data-l1key=id]').jeeValue()
      let remove = new Promise((resolve) => {
        domUtils.ajax({
          url : volvocarsFrontEnd.ajaxUrl,
          data : {
            action: "removeAccount",
            id: accountId,
          },
          error: function(error) {
            jeedomUtils.showAlert({ message: error.result, level: 'danger'})
            resolve(false)
          },
          success: function(data) {
            if (data.state != 'ok') {
              jeedomUtils.showAlert({ message: data.result, level: 'danger'})
              resolve(false)
              return
            }
            resolve(true)
          }
        })
      })
      let isRemoved = await remove
      if (isRemoved) {
        editAccount.close()
      }
    },

    _save: function() {
      return new Promise((resolve) => {
        let account = editAccount.modal.getJeeValues('.accountAttr');
        account = JSON.stringify(account[0])
        domUtils.ajax({
          url : volvocarsFrontEnd.ajaxUrl,
          data : {
            action: "saveAccount",
            account: account,
          },
          error: function(error) {
            jeedomUtils.showAlert({ message: error.result, level: 'danger'})
            resolve(false)
          },
          success: function(data) {
            if (data.state != 'ok') {
              jeedomUtils.showAlert({ message: data.result, level: 'danger'})
              resolve(false)
              return
            }
            editAccount.modal.setJeeValues(data.result,'.accountAttr')
            editAccount.unsavedChanges = false
            resolve(true)
          }
        })
      })
    },

    cancel: function() {
      editAccount.close()
    },

    save: async function() {
      let isSaved = await editAccount._save()
      editAccount.getStatus()
    },

    saveAndClose: async function() {
      let isSaved = await editAccount._save()
      if (isSaved) {
        editAccount.close()
      }
    },

    close: function() {
      jeeDialog.get(editAccount.modal).close()
    },

    onClose: function() {
      jeeDialog.get(editAccount.modal).destroy()
      window.loadPage(window.location.href)
    },
  }
}
