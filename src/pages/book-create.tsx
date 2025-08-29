import { useNavigate } from "react-router-dom";
import Layout from "../components/layout";
import { Button, Container, Divider, TextInput, MultiSelect } from "@mantine/core";
import { isNotEmpty, useForm } from "@mantine/form";
import { useEffect, useState } from "react";
import axios, { AxiosError } from "axios";
import { notifications } from "@mantine/notifications";
import { Book } from "../lib/models";
import { DateTimePicker } from "@mantine/dates";

interface Genre {
  id: number;
  title: string;
}

export default function BookCreatePage() {
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [genres, setGenres] = useState<Genre[]>([]);

  // โหลด genres จาก API
  useEffect(() => {
    axios.get<Genre[]>("/genres").then((res) => {
      setGenres(res.data);
    });
  }, []);

  const bookCreateForm = useForm({
    initialValues: {
      title: "",
      author: "",
      publishedAt: new Date(),
      info: "",
      summary: "",
      genresId: [] as number[],
    },

    validate: {
      title: isNotEmpty("กรุณาระบุชื่อหนังสือ"),
      author: isNotEmpty("กรุณาระบุชื่อผู้แต่ง"),
      publishedAt: isNotEmpty("กรุณาระบุวันที่พิมพ์หนังสือ"),
      info : isNotEmpty("กรุณาระบุรายละเอียดหนังสือ"), 
      summary : isNotEmpty("กรุณาระบุเรื่องย่อ"), 
      genresId: (value) =>
        value.length === 0 ? "กรุณาเลือกหมวดหมู่หนังสืออย่างน้อย 1 หมวด" : null,
    },
  });

  const handleSubmit = async (values: typeof bookCreateForm.values) => {
    try {
      setIsProcessing(true);
      const response = await axios.post<{ message?: string; book: Book; bookid: number }>(
        `/books`,
        {
          ...values,
          publishedAt: values.publishedAt.toISOString(), // backend รับ string
        }
      );

      notifications.show({
        title: "เพิ่มข้อมูลหนังสือสำเร็จ",
        message: "ข้อมูลหนังสือได้รับการเพิ่มเรียบร้อยแล้ว",
        color: "teal",
      });

      navigate(`/books/${response.data.bookid}`);
    } catch (error) {
      if (error instanceof AxiosError) {
        if (error.response?.status === 400) {
          notifications.show({
            title: "ข้อมูลไม่ถูกต้อง",
            message: "กรุณาตรวจสอบข้อมูลที่กรอกใหม่อีกครั้ง",
            color: "red",
          });
        } else {
          notifications.show({
            title: "เกิดข้อผิดพลาดบางอย่าง",
            message: "กรุณาลองใหม่อีกครั้ง",
            color: "red",
          });
        }
      } else {
        notifications.show({
          title: "เกิดข้อผิดพลาดบางอย่าง",
          message: "กรุณาลองใหม่อีกครั้ง หรือดูที่ Console สำหรับข้อมูลเพิ่มเติม",
          color: "red",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Layout>
      <Container className="mt-8">
        <h1 className="text-xl">เพิ่มหนังสือในระบบ</h1>

        <form onSubmit={bookCreateForm.onSubmit(handleSubmit)} className="space-y-8">
          <TextInput
            label="ชื่อหนังสือ"
            placeholder="ชื่อหนังสือ"
            {...bookCreateForm.getInputProps("title")}
          />

          <TextInput
            label="ชื่อผู้แต่ง"
            placeholder="ชื่อผู้แต่ง"
            {...bookCreateForm.getInputProps("author")}
          />

          <DateTimePicker
            label="วันที่พิมพ์"
            placeholder="วันที่พิมพ์"
            {...bookCreateForm.getInputProps("publishedAt")}
          />

          <TextInput
            label="รายละเอียดหนังสือ"
            placeholder="รายละเอียดหนังสือ"
            {...bookCreateForm.getInputProps("info")}
          />

          <TextInput
            label="เรื่องย่อ"
            placeholder="เรื่องย่อ"
            {...bookCreateForm.getInputProps("summary")}
          />

          <MultiSelect
            label="หมวดหมู่"
            placeholder="เลือกหมวดหมู่หนังสือ"
            data={genres.map((g) => ({ value: g.id.toString(), label: g.title }))}
            value={bookCreateForm.values.genresId.map((id) => id.toString())}
            onChange={(values) =>
              bookCreateForm.setFieldValue("genresId", values.map((v) => Number(v)))
            }
            error={bookCreateForm.errors.genresId}
          />

          <Divider />

          <Button type="submit" loading={isProcessing}>
            บันทึกข้อมูล
          </Button>
        </form>
      </Container>
    </Layout>
  );
}
