import { FileText } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { importMenu } from '@/api/menu-imports'
import { ErrorAlert } from '@/components/error-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FieldError } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import {
  ACCEPTED_FILES,
  ACCEPTED_PHOTOS,
  fileProblem,
  formatSize,
  isPhoto,
  listProblem,
} from '@/features/menu-import/files'
import { useSubmit } from '@/features/session/use-submit'

/** Con estos errores no cambia nada volver a enviar las mismas fotos. */
const NOT_WORTH_RETRYING = ['invalid_files', 'unreadable', 'rate_limited']

export function CargarCartaPage() {
  const navigate = useNavigate()
  const { submit, pending, message, code, fields } = useSubmit()
  const [files, setFiles] = useState<File[]>([])
  const [sent, setSent] = useState<File[] | null>(null)

  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  // Lo que contestó el servidor deja de valer en cuanto cambia la lista.
  const answered = sent === files
  const problemOf = (file: File, index: number) =>
    fileProblem(file) ?? (answered ? fields[`files.${index}`] : undefined)
  const problem = listProblem(files) ?? (answered ? (message ?? fields.files ?? null) : null)
  const canSend =
    files.length > 0 && !listProblem(files) && !files.some((file, index) => problemOf(file, index))
  const retrying = answered && code !== null && !NOT_WORTH_RETRYING.includes(code)

  const add = (added: Iterable<File>) => {
    // Se copia ya: al vaciar el selector, su lista de archivos también se vacía.
    const copy = [...added]
    setFiles((current) => [...current, ...copy])
  }

  const send = () => {
    setSent(files)
    return submit(async () => {
      try {
        const { id } = await importMenu(files)
        const review = () => navigate(`/panel/cargar/${id}`)
        if (open.current) return void review()
        // Se fue a otra pantalla: ahí puede estar escribiendo, así que no se le mueve de sitio.
        toast.success('Tu carta está lista', {
          duration: Infinity,
          action: { label: 'Revisar', onClick: review },
          classNames: { actionButton: 'h-11! px-4!' },
        })
      } catch (error) {
        if (!open.current && error instanceof ApiError) toast.error(error.message)
        throw error
      }
    })
  }

  return (
    <>
      <title>Cargar carta · MenuYa</title>
      <div>
        <h1 className="text-2xl font-bold">Carga tu carta</h1>
        <p className="text-muted-foreground">
          Sube fotos de tu carta y te armamos el menú. Podrás revisarlo antes de que cambie nada.
        </p>
      </div>

      {pending ? (
        <Reading />
      ) : (
        <>
          <DropZone onAdd={add} />
          {files.length > 0 && (
            <Card>
              <CardContent>
                <ul aria-label="Tu carta" className="divide-y">
                  {files.map((file, index) => (
                    <ChosenFile
                      // Dos fotos pueden llamarse igual, y la misma se puede elegir dos veces.
                      key={`${index}-${file.name}-${file.lastModified}`}
                      file={file}
                      problem={problemOf(file, index)}
                      onRemove={() => setFiles(files.filter((_, other) => other !== index))}
                    />
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          <ErrorAlert message={problem} />
          <Button className="h-11 w-full text-base" disabled={!canSend} onClick={send}>
            {retrying ? 'Reintentar' : 'Leer mi carta'}
          </Button>
        </>
      )}
    </>
  )
}

function DropZone({ onAdd }: { onAdd: (files: Iterable<File>) => void }) {
  const [over, setOver] = useState(false)

  function handleDrop(event: DragEvent) {
    // Sin esto, el navegador abriría la foto en lugar de la aplicación.
    event.preventDefault()
    setOver(false)
    onAdd(event.dataTransfer.files)
  }

  return (
    <div
      data-over={over || undefined}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className="flex flex-col gap-3 rounded-xl border-2 border-dashed border-input p-4 text-center data-over:border-primary data-over:bg-accent sm:items-center sm:py-8"
    >
      <p className="font-semibold">Hasta 3 fotos, o un PDF</p>
      <p className="text-sm text-muted-foreground pointer-coarse:hidden">
        Arrastra aquí los archivos o elígelos en tu equipo
      </p>
      <FilePicker
        label="Tomar foto"
        accept={ACCEPTED_PHOTOS}
        capture="environment"
        // En una computadora abriría el mismo selector que el otro botón.
        className="pointer-fine:hidden"
        onAdd={onAdd}
      />
      <FilePicker label="Elegir archivos" accept={ACCEPTED_FILES} multiple onAdd={onAdd} />
      <p className="text-sm text-muted-foreground">Máximo 10 MB cada uno</p>
    </div>
  )
}

interface FilePickerProps {
  label: string
  accept: string
  capture?: 'environment'
  multiple?: boolean
  className?: string
  onAdd: (files: Iterable<File>) => void
}

/** Un selector de archivos con aspecto de botón. */
function FilePicker({ label, className = '', onAdd, ...input }: FilePickerProps) {
  return (
    <Button
      asChild
      variant="outline"
      className={`relative h-11 cursor-pointer px-6 text-base has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${className}`}
    >
      <label>
        <input
          type="file"
          className="sr-only"
          onChange={(event) => {
            onAdd(event.target.files ?? [])
            // Para que elegir otra vez el mismo archivo, tras quitarlo, también cuente.
            event.target.value = ''
          }}
          {...input}
        />
        {label}
      </label>
    </Button>
  )
}

interface ChosenFileProps {
  file: File
  problem?: string
  onRemove: () => void
}

function ChosenFile({ file, problem, onRemove }: ChosenFileProps) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <Thumbnail file={file} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{file.name}</p>
        <p className="text-muted-foreground">{formatSize(file)}</p>
        {problem && <FieldError>{problem}</FieldError>}
      </div>
      <Button
        variant="ghost"
        className="h-11 px-4"
        aria-label={`Quitar ${file.name}`}
        onClick={onRemove}
      >
        Quitar
      </Button>
    </li>
  )
}

function Thumbnail({ file }: { file: File }) {
  const show = useCallback(
    (image: HTMLImageElement) => {
      const url = URL.createObjectURL(file)
      image.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file],
  )

  return (
    <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
      {isPhoto(file) ? (
        <img ref={show} alt="" className="size-full object-cover" />
      ) : (
        <FileText aria-hidden="true" />
      )}
    </div>
  )
}

/** La API no dice cuánto falta: la barra avanza al ritmo de una lectura normal y nunca se llena. */
function Reading() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setSeconds((count) => count + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <Card>
      <CardContent className="space-y-4 py-4 text-center">
        <p role="status">
          <span className="block text-lg font-semibold">Leyendo tu carta…</span>{' '}
          <span className="mt-1 block text-muted-foreground first-letter:uppercase">
            suele tardar menos de un minuto
          </span>
        </p>
        <Progress
          aria-label="Leyendo tu carta"
          value={95 * (1 - Math.exp(-(seconds + 1) / 20))}
          className="h-1.5 *:duration-1000 *:ease-linear"
        />
      </CardContent>
    </Card>
  )
}
