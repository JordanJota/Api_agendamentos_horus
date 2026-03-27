const { z, date } = require("zod");
const express = require("express");
const app = express();
const port = 3000;
let proximo_id = 2;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let Agendamentos = [
  {
    id: 1,
    paciente_nome: "Jordan",
    paciente_email: "jordanjota28@gmail.com",
    data: "2026-03-26T17:33:18.136Z",
    creado: "2026-03-26T01:59:52Z"
  }
];

const agendamentoSchemaPost = z.object({
  paciente_nome: z.string().min(1, "Nome é obrigatório"),
  paciente_email: z.email("Email inválido"),
  data: z.iso.datetime("Data inválida")
});

const agendamentoSchemaPacth = agendamentoSchemaPost.partial().strict()

const Erro_400 = (res) => res.status(400).json({ erro: "ID inválido" });
const Erro_404 = (res) => res.status(404).json({ erro: "Recurso não encontrado" });

function validardata(res,result){
   result.data.data = new Date(result.data.data);

   if (!(result.data.data.getDay() >= 1 && result.data.data.getDay() <= 5)) {
     return res.status(400).json({ Erro: "Data tem que ser dia de semana" });
   }

   if (result.data.data.getTime() < Date.now()) {
     return res
       .status(400)
       .json({
         Erro: `Data/Hora tem que ser maior que ${new Date().toLocaleString()}`,
       });
   }

   if (new Date(result.data.data).getUTCHours() < 8 ||new Date(result.data.data).getUTCHours() > 17) {
     return res.status(400).json({ Erro: "Hora tem que ser entre as 8 e 17" });
   }

   if (
     Agendamentos.findIndex(
       (consulta) =>
         consulta.data.split(":")[0] ==
         result.data.data.toISOString().split(":")[0],
     ) != -1
   ) {
     return res.status(409).json({ Erro: "Horario ocupado" });
   } 
   result.data.data = result.data.data.toISOString();
   return true

}

// Agendas de consultas(clinica de psicologia)
app.get("/Agendamentos", (req, res) => {
    return res.json(Agendamentos);
});

app.get("/Agendamentos/:id", (req, res) => {
  let id = Number(req.params.id);
  if (!id) return Erro_400(res);
  let Agendamento = Agendamentos[Agendamentos.findIndex((Agendamento) => Agendamento.id == id)];
  if (!Agendamento) return Erro_404(res);
  return res.json(Agendamento);
});

app.post("/Agendamentos", (req, res) => {
    let result = agendamentoSchemaPost.safeParse(req.body);

    if (!result.success) {return res.status(400).json({ Erro: result.error.issues[0].message });}
       
    if (validardata(res,result) != true){return;}
    const novo_agendamento = {
      id: proximo_id,
      paciente_nome: result.data.paciente_nome,
      paciente_email: result.data.paciente_email,
      data: result.data.data,
      creado:
        new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().split(".")[0] +
        "Z",
    };
    proximo_id += 1;
    Agendamentos.push(novo_agendamento);
    return res.status(201).json(novo_agendamento);
});

app.patch("/Agendamentos/:id", (req, res) => {
  let id = Number(req.params.id);
  if (!id) return Erro_400(res);
  let agendamento = Agendamentos.find((a) => a.id === id);
  if (!agendamento) {return Erro_404(res);}

  let result = agendamentoSchemaPacth.safeParse(req.body);
  if (!result.success) {return res.status(400).json({ Erro: result.error.issues[0].message });}

  if (Object.keys(result.data).length === 0) {return res.status(400).json({ Erro: "Envie pelo menos um campo para atualizar" });}

  if (result.data.data) {
      const retorno = validardata(res, result);
      if (retorno !== true) {
        return;}}

    Object.assign(agendamento, result.data);
    return res.status(200).json(agendamento);
});

app.delete("/Agendamentos/:id", (req, res) => {
  let id = Number(req.params.id);
  if (!id) return Erro_400(res);
  let indice = Agendamentos.findIndex((Agendamento) => Agendamento.id == id);
  if (indice == -1) return Erro_404(res);
  Agendamentos.splice(indice, 1);
  return res.status(204).send();
});

app.listen(port, () => {
  console.log(`App rodando na porta ${port}`);
});
