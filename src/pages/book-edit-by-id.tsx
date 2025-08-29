import useSWR from "swr";
import { Book } from "../lib/models";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "../components/layout";
import {
  Alert,
  Button,
  Container,
  Divider,
  MultiSelect,
  TextInput,
  Textarea,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import Loading from "../components/loading";
import { IconAlertTriangleFilled, IconTrash } from "@tabler/icons-react";
import { isNotEmpty, useForm } from "@mantine/form";
import { useEffect, useState } from "react";
import axios, { AxiosError } from "axios";
import { notifications } from "@mantine/notifications";
import { modals } from "@mantine/modals";
import dayjs from "dayjs";

interface Genre {
  id: number;
  title: string;
}

export default function BookEditById() {
  const { bookId } = useParams();
  const navigate = useNavigate();

  const [isProcessing, setIsProcessing] = useState(false);
  const [genresOptions, setGenresOptions] = useState<Genre[]>([]);

  // โหลดรายการ genres จาก backend
  useEffect(() => {
    axios
      .get<Genre[]>("/genres")
      .then((res) => setGenresOptions(res.data))
      .catch((err) => console.error("Failed to fetch genres:", err));
  }, []);

  const { data: book, isLoading, error } = useSWR<Book>(`/books/${bookId}`);
  const [isSetInitialValues, setIsSetInitialValues] = useState(false);

  const bookEditForm = useForm({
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
    },
  });

  // set initial values เมื่อโหลดข้อมูล book สำเร็จ
  useEffect(() => {
    if (!isSetInitialValues && book) {
      bookEditForm.setValues({
        title: book.title,
        author: book.author,
        publishedAt: dayjs(book.publishedAt).toDate(),
        info: book.info || "",
        summary: book.summary || "",
        genresId: book.genres ? book.genres.split(",").map((id) => Number(id)) : [],
      });
      setIsSetInitialValues(true);
    }
  }, [book, bookEditForm, isSetInitialValues]);

  const handleSubmit = async (values: typeof bookEditForm.values) => {
    try {
      setIsProcessing(true);
      await axios.patch(`/books/${bookId}`, {
        ...values,
        publishedAt: values.publishedAt.toISOString(),
      });
      notifications.show({
        title: "แก้ไขข้อมูลหนังสือสำเร็จ",
        message: "ข้อมูลหนังสือได้รับการแก้ไขเรียบร้อยแล้ว",
        color: "teal",
      });
      navigate(`/books/${bookId}`);
    } catch (error) {
      if (error instanceof AxiosError) {
        notifications.show({
          title: "เกิดข้อผิดพลาด",
          message: error.response?.data?.error || "กรุณาลองใหม่อีกครั้ง",
          color: "red",
        });
      } else {
        notifications.show({
          title: "เกิดข้อผิดพลาด",
          message: "กรุณาลองใหม่อีกครั้ง",
          color: "red",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsProcessing(true);
      await axios.delete(`/books/${bookId}`);
      notifications.show({
        title: "ลบหนังสือสำเร็จ",
        message: "ลบหนังสือเล่มนี้ออกจากระบบเรียบร้อยแล้ว",
        color: "green",
      });
      navigate("/books");
    } catch (error) {
      notifications.show({
        title: "เกิดข้อผิดพลาด",
        message: "ไม่สามารถลบหนังสือได้",
        color: "red",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Layout>
      <Container className="mt-8">
        <h1 className="text-xl">แก้ไขข้อมูลหนังสือ</h1>

        {isLoading && !error && <Loading />}
        {error && (
          <Alert
            color="red"
            title="เกิดข้อผิดพลาดในการอ่านข้อมูล"
            icon={<IconAlertTriangleFilled />}
          >
            {error.message}
          </Alert>
        )}

        {!!book && (
          <form onSubmit={bookEditForm.onSubmit(handleSubmit)} className="space-y-6">
            <TextInput
              label="ชื่อหนังสือ"
              placeholder="ชื่อหนังสือ"
              {...bookEditForm.getInputProps("title")}
            />

            <TextInput
              label="ชื่อผู้แต่ง"
              placeholder="ชื่อผู้แต่ง"
              {...bookEditForm.getInputProps("author")}
            />

            <DateTimePicker
              label="วันที่พิมพ์"
              placeholder="วันที่พิมพ์"
              {...bookEditForm.getInputProps("publishedAt")}
            />

            <Textarea
              label="รายละเอียดหนังสือ"
              placeholder="รายละเอียดหนังสือ"
              {...bookEditForm.getInputProps("info")}
            />

            <Textarea
              label="เรื่องย่อ"
              placeholder="เรื่องย่อ"
              {...bookEditForm.getInputProps("summary")}
            />

            <MultiSelect
              label="หมวดหมู่"
              placeholder="เลือกหมวดหมู่"
              data={genresOptions.map((g) => ({ value: g.id.toString(), label: g.title }))}
              value={bookEditForm.values.genresId.map((id) => id.toString())}
              onChange={(values) =>
                bookEditForm.setFieldValue(
                  "genresId",
                  values.map((v) => Number(v))
                )
              }
            />

            <Divider />

            <div className="flex justify-between">
              <Button
                color="red"
                leftSection={<IconTrash />}
                size="xs"
                onClick={() =>
                  modals.openConfirmModal({
                    title: "คุณต้องการลบหนังสือเล่มนี้ใช่หรือไม่",
                    children: (
                      <span className="text-xs">
                        เมื่อคุณดำเนินการลบหนังสือเล่มนี้แล้ว จะไม่สามารถย้อนกลับได้
                      </span>
                    ),
                    labels: { confirm: "ลบ", cancel: "ยกเลิก" },
                    onConfirm: handleDelete,
                    confirmProps: { color: "red" },
                  })
                }
              >
                ลบหนังสือนี้
              </Button>

              <Button type="submit" loading={isLoading || isProcessing}>
                บันทึกข้อมูล
              </Button>
            </div>
          </form>
        )}
      </Container>
    </Layout>
  );
}
